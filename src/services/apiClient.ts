import { CATEGORY_LABELS, SEED_FORUM_POSTS, VERIFIED_HELPLINES } from '../data/constants';
import {
  AuditLogEntry,
  CaseWorkflowStatus,
  GeoLocationData,
  IncidentAnalysis,
  IncidentCase,
  LanguageCode,
  LocationAdvisory,
  PublicForumPost,
  SupportContact,
  TranscriptRecord,
} from '../types/saheli';
import { cleanSpeechFillers, runIncidentAnalysis, sanitizeForPublicForum } from './aiPipeline';

const STORAGE_KEYS = {
  CASES: 'saheli_ai_cases_v22',
  AUDIT: 'saheli_ai_audit_v22',
  FORUM: 'saheli_ai_forum_v22',
  FORUM_VOTES: 'saheli_ai_forum_votes_v22',
  SESSION_USER_ID: 'saheli_ai_session_uid_v22',
};

export interface UserForumVoteMap {
  helpfulPostIds: string[];
  corroboratedPostIds: string[];
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getForumSessionUserId(): string {
  let uid = readStorage<string>(STORAGE_KEYS.SESSION_USER_ID, '');
  if (!uid) {
    uid = `USR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    writeStorage(STORAGE_KEYS.SESSION_USER_ID, uid);
  }
  return uid;
}

export function getUserForumVotes(): UserForumVoteMap {
  return readStorage<UserForumVoteMap>(STORAGE_KEYS.FORUM_VOTES, {
    helpfulPostIds: [],
    corroboratedPostIds: [],
  });
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const logs = readStorage<AuditLogEntry[]>(STORAGE_KEYS.AUDIT, []);
  const record: AuditLogEntry = {
    ...entry,
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
  };
  writeStorage(STORAGE_KEYS.AUDIT, [record, ...logs].slice(0, 200));
  return record;
}

export function getAuditLogs(): AuditLogEntry[] {
  return readStorage<AuditLogEntry[]>(STORAGE_KEYS.AUDIT, []);
}

export async function transcribeVoicePayload(params: {
  transcriptText: string;
  languageHint: LanguageCode;
  source: 'voice' | 'text' | 'demo';
}): Promise<TranscriptRecord> {
  const trimmed = params.transcriptText.trim();
  if (!trimmed) {
    throw new Error('EMPTY_TRANSCRIPT: Please speak or enter your concern before proceeding.');
  }

  const record: TranscriptRecord = {
    id: `TRN-${Date.now()}`,
    rawText: trimmed,
    cleanedText: cleanSpeechFillers(trimmed),
    detectedLanguage: params.languageHint,
    confidence: params.source === 'voice' ? 0.9 : 0.99,
    source: params.source,
    createdAt: new Date().toISOString(),
  };

  appendAuditLog({
    actor: 'user',
    action: 'POST /api/voice/transcribe',
    resourceId: record.id,
    details: `source=${params.source}, lang=${params.languageHint}`,
  });

  return record;
}

export async function analyzeIncident(rawText: string): Promise<IncidentAnalysis> {
  if (!rawText.trim()) {
    throw new Error('EMPTY_INPUT: Incident text cannot be empty.');
  }
  const analysis = await runIncidentAnalysis(rawText);
  appendAuditLog({
    actor: 'system',
    action: 'POST /api/incidents/analyze',
    resourceId: analysis.category,
    details: `category=${analysis.category}, urgency=${analysis.urgency}`,
  });
  return analysis;
}

export async function createIncidentCase(
  payload: Omit<IncidentCase, 'caseId' | 'submittedAt' | 'updatedAt' | 'status'>
): Promise<IncidentCase> {
  if (!payload.analysis.userConfirmed) {
    throw new Error('CONFIRMATION_REQUIRED: Confirm the incident summary before creating a case.');
  }

  const now = new Date().toISOString();
  const code = Math.floor(1000 + Math.random() * 9000);
  const newCase: IncidentCase = {
    ...payload,
    caseId: `SHL-2026-${code}`,
    status: 'Received',
    submittedAt: now,
    updatedAt: now,
  };

  const existing = readStorage<IncidentCase[]>(STORAGE_KEYS.CASES, []);
  writeStorage(STORAGE_KEYS.CASES, [newCase, ...existing]);

  if (payload.consent.publicForumOptIn) {
    publishAnonymizedForumPost({
      localityTag: payload.location?.localityTag || 'General Area',
      category: payload.analysis.category,
      urgency: payload.analysis.urgency,
      timeWindow: payload.additionalDetails?.approximateTime || 'Recently reported',
      rawSummary: payload.analysis.summary,
    });
  }

  appendAuditLog({
    actor: 'user',
    action: 'POST /api/incidents',
    resourceId: newCase.caseId,
    details: `category=${newCase.analysis.category}, forumOptIn=${payload.consent.publicForumOptIn}`,
  });

  return newCase;
}

export function getIncidentById(caseId: string): IncidentCase | undefined {
  const cases = readStorage<IncidentCase[]>(STORAGE_KEYS.CASES, []);
  return cases.find((c) => c.caseId.toLowerCase() === caseId.trim().toLowerCase());
}

export function listIncidents(): IncidentCase[] {
  return readStorage<IncidentCase[]>(STORAGE_KEYS.CASES, []);
}

export function addEvidenceNoteToCase(caseId: string, noteText: string): IncidentCase {
  const trimmed = noteText.trim();
  if (!trimmed) throw new Error('EMPTY_NOTE');

  const cases = readStorage<IncidentCase[]>(STORAGE_KEYS.CASES, []);
  const idx = cases.findIndex((c) => c.caseId === caseId);
  if (idx === -1) throw new Error('CASE_NOT_FOUND');

  const note = {
    id: `EVD-${Date.now()}`,
    text: trimmed,
    createdAt: new Date().toISOString(),
  };

  const updated: IncidentCase = {
    ...cases[idx],
    evidenceNotes: [...(cases[idx].evidenceNotes || []), note],
    updatedAt: new Date().toISOString(),
  };
  cases[idx] = updated;
  writeStorage(STORAGE_KEYS.CASES, cases);

  appendAuditLog({
    actor: 'user',
    action: 'POST /api/incidents/:id/evidence',
    resourceId: caseId,
    details: 'Evidence note appended',
  });

  return updated;
}

export function updateIncidentStatus(
  caseId: string,
  nextStatus: CaseWorkflowStatus,
  reviewerNote?: string
): IncidentCase {
  const cases = readStorage<IncidentCase[]>(STORAGE_KEYS.CASES, []);
  const idx = cases.findIndex((c) => c.caseId === caseId);
  if (idx === -1) throw new Error('CASE_NOT_FOUND');

  const updated: IncidentCase = {
    ...cases[idx],
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };
  cases[idx] = updated;
  writeStorage(STORAGE_KEYS.CASES, cases);

  appendAuditLog({
    actor: 'reviewer',
    action: 'PATCH /api/incidents/:id/status',
    resourceId: caseId,
    details: `status=${nextStatus}${reviewerNote ? ` | note=${reviewerNote}` : ''}`,
  });

  return updated;
}

export function getSupportContacts(): SupportContact[] {
  return VERIFIED_HELPLINES;
}

export async function recordLocationShareConsent(params: {
  caseId?: string;
  location: GeoLocationData;
  channel: 'whatsapp' | 'sms' | 'clipboard';
  recipientPhone?: string;
}): Promise<{ shareUrl?: string; messageText: string }> {
  const mapsUrl = `https://maps.google.com/?q=${params.location.latitude},${params.location.longitude}`;
  const messageText = `SAHELI AI Location Share: ${params.location.addressLabel}${
    params.location.landmarkNote ? ` (${params.location.landmarkNote})` : ''
  } — Map: ${mapsUrl}`;

  appendAuditLog({
    actor: 'user',
    action: 'POST /api/location/share',
    resourceId: params.caseId ?? 'UNASSIGNED',
    details: `consented_channel=${params.channel}`,
  });

  const digits = (params.recipientPhone ?? '').replace(/\D/g, '');
  if (params.channel === 'whatsapp') {
    const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
    return { shareUrl: `${base}?text=${encodeURIComponent(messageText)}`, messageText };
  }
  if (params.channel === 'sms') {
    return {
      shareUrl: `sms:${digits}?body=${encodeURIComponent(messageText)}`,
      messageText,
    };
  }
  return { messageText };
}

export function listForumPosts(): PublicForumPost[] {
  const stored = readStorage<PublicForumPost[] | null>(STORAGE_KEYS.FORUM, null);
  if (!stored) {
    writeStorage(STORAGE_KEYS.FORUM, SEED_FORUM_POSTS);
    return SEED_FORUM_POSTS;
  }
  return stored;
}

export function publishAnonymizedForumPost(params: {
  localityTag: string;
  category: PublicForumPost['category'];
  urgency: PublicForumPost['urgency'];
  timeWindow: string;
  rawSummary: string;
}): PublicForumPost {
  const posts = listForumPosts();
  const post: PublicForumPost = {
    id: `FRM-${Date.now().toString().slice(-5)}`,
    localityTag: params.localityTag.trim() || 'General Area',
    category: params.category,
    urgency: params.urgency,
    timeWindow: params.timeWindow.trim() || 'Recently reported',
    sanitizedSummary: sanitizeForPublicForum(params.rawSummary),
    helpfulCount: 1,
    corroborations: 1,
    comments: [],
    createdAt: new Date().toISOString(),
  };
  writeStorage(STORAGE_KEYS.FORUM, [post, ...posts]);
  appendAuditLog({
    actor: 'system',
    action: 'POST /api/forum/alerts',
    resourceId: post.id,
    details: `Sanitized community alert published for ${post.localityTag}`,
  });
  return post;
}

/**
 * Single-vote toggle per user session for "Helpful" (Support)
 */
export function toggleHelpfulForumPost(postId: string): {
  posts: PublicForumPost[];
  votes: UserForumVoteMap;
} {
  const votes = getUserForumVotes();
  const alreadyVoted = votes.helpfulPostIds.includes(postId);

  const nextVotes: UserForumVoteMap = {
    ...votes,
    helpfulPostIds: alreadyVoted
      ? votes.helpfulPostIds.filter((id) => id !== postId)
      : [...votes.helpfulPostIds, postId],
  };

  const posts = listForumPosts().map((p) => {
    if (p.id !== postId) return p;
    const delta = alreadyVoted ? -1 : 1;
    return { ...p, helpfulCount: Math.max(0, (p.helpfulCount || 0) + delta) };
  });

  writeStorage(STORAGE_KEYS.FORUM_VOTES, nextVotes);
  writeStorage(STORAGE_KEYS.FORUM, posts);
  return { posts, votes: nextVotes };
}

/**
 * Single-vote toggle per user session for "Faced This Too" (Corroboration)
 */
export function toggleCorroborateForumPost(postId: string): {
  posts: PublicForumPost[];
  votes: UserForumVoteMap;
} {
  const votes = getUserForumVotes();
  const alreadyVoted = votes.corroboratedPostIds.includes(postId);

  const nextVotes: UserForumVoteMap = {
    ...votes,
    corroboratedPostIds: alreadyVoted
      ? votes.corroboratedPostIds.filter((id) => id !== postId)
      : [...votes.corroboratedPostIds, postId],
  };

  const posts = listForumPosts().map((p) => {
    if (p.id !== postId) return p;
    const delta = alreadyVoted ? -1 : 1;
    return { ...p, corroborations: Math.max(1, p.corroborations + delta) };
  });

  writeStorage(STORAGE_KEYS.FORUM_VOTES, nextVotes);
  writeStorage(STORAGE_KEYS.FORUM, posts);
  appendAuditLog({
    actor: 'user',
    action: 'POST /api/forum/alerts/:id/corroborate',
    resourceId: postId,
    details: alreadyVoted ? 'Community corroboration removed' : 'Community corroboration added',
  });
  return { posts, votes: nextVotes };
}

export function addForumComment(postId: string, rawComment: string): PublicForumPost[] {
  const sanitized = sanitizeForPublicForum(rawComment);
  if (!sanitized) return listForumPosts();
  const currentUserId = getForumSessionUserId();
  const shortTag = currentUserId.slice(-3);

  const posts = listForumPosts().map((p) =>
    p.id === postId
      ? {
          ...p,
          comments: [
            ...(p.comments || []),
            {
              id: `CMT-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
              authorId: currentUserId,
              authorAlias: `You (Member #${shortTag})`,
              text: sanitized,
              createdAt: new Date().toISOString(),
            },
          ],
        }
      : p
  );
  writeStorage(STORAGE_KEYS.FORUM, posts);
  return posts;
}

export function editForumComment(
  postId: string,
  commentId: string,
  updatedRawText: string
): PublicForumPost[] {
  const sanitized = sanitizeForPublicForum(updatedRawText);
  if (!sanitized) return listForumPosts();
  const currentUserId = getForumSessionUserId();

  const posts = listForumPosts().map((p) => {
    if (p.id !== postId) return p;
    return {
      ...p,
      comments: (p.comments || []).map((c) =>
        c.id === commentId && c.authorId === currentUserId
          ? { ...c, text: sanitized, updatedAt: new Date().toISOString() }
          : c
      ),
    };
  });

  writeStorage(STORAGE_KEYS.FORUM, posts);
  appendAuditLog({
    actor: 'user',
    action: 'PATCH /api/forum/comments/:id',
    resourceId: commentId,
    details: 'User edited own forum comment',
  });
  return posts;
}

export function deleteForumComment(postId: string, commentId: string): PublicForumPost[] {
  const currentUserId = getForumSessionUserId();

  const posts = listForumPosts().map((p) => {
    if (p.id !== postId) return p;
    return {
      ...p,
      comments: (p.comments || []).filter(
        (c) => !(c.id === commentId && c.authorId === currentUserId)
      ),
    };
  });

  writeStorage(STORAGE_KEYS.FORUM, posts);
  appendAuditLog({
    actor: 'user',
    action: 'DELETE /api/forum/comments/:id',
    resourceId: commentId,
    details: 'User deleted own forum comment',
  });
  return posts;
}

export function computeLocationAdvisories(posts: PublicForumPost[]): LocationAdvisory[] {
  const byLocality = new Map<string, PublicForumPost[]>();
  posts.forEach((p) => {
    const key = p.localityTag.trim();
    const arr = byLocality.get(key) || [];
    arr.push(p);
    byLocality.set(key, arr);
  });

  const advisories: LocationAdvisory[] = [];
  byLocality.forEach((items, localityTag) => {
    const totalCorroborations = items.reduce((acc, item) => acc + item.corroborations, 0);
    if (items.length >= 2 || totalCorroborations >= 5) {
      const cats = Array.from(new Set(items.map((i) => i.category)));
      const catNames = cats.map((c) => CATEGORY_LABELS[c]).join(' & ');
      advisories.push({
        localityTag,
        reportCount: items.length,
        totalCorroborations,
        topCategories: cats,
        advisoryMessage: `Community Advisory for ${localityTag}: ${items.length} anonymized reports (${totalCorroborations} community confirmations) involving ${catNames}. Stay in well-lit public areas and share live location with a trusted contact.`,
      });
    }
  });

  return advisories.sort((a, b) => b.totalCorroborations - a.totalCorroborations);
}
