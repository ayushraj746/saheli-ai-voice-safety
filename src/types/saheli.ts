export type LanguageCode = 'en' | 'hi' | 'hinglish';
export type UiLanguage = 'en' | 'hi';

export type ConcernCategory =
  | 'harassment'
  | 'stalking'
  | 'threats'
  | 'domestic_abuse'
  | 'immediate_danger'
  | 'general_support';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type CaseWorkflowStatus = 'Received' | 'Under Review' | 'Referred' | 'Closed';

export type AppScreen =
  | 'welcome'
  | 'dashboard'
  | 'emergency'
  | 'voice_report'
  | 'ai_review'
  | 'location'
  | 'case_tracking'
  | 'public_forum'
  | 'reviewer';

export interface UserProfile {
  id: string;
  anonymous: boolean;
  isMinor: boolean;
  preferredLanguage: UiLanguage;
  voiceGuidanceEnabled: boolean;
  trustedContactName?: string;
  trustedContactPhone?: string;
  createdAt: string;
}

export interface TranscriptRecord {
  id: string;
  rawText: string;
  cleanedText: string;
  detectedLanguage: LanguageCode;
  confidence: number;
  source: 'voice' | 'text' | 'demo';
  createdAt: string;
}

export interface IncidentAnalysis {
  detectedLanguage: LanguageCode;
  category: ConcernCategory;
  urgency: UrgencyLevel;
  rawTranscript: string;
  transcript: string;
  summary: string;
  confidence: number;
  clarifyingQuestions: string[];
  userConfirmed: boolean;
}

export interface GeoLocationData {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  addressLabel: string;
  localityTag: string;
  landmarkNote?: string;
  source: 'gps' | 'ip_fallback' | 'place_search' | 'manual_pin' | 'preset';
  updatedAt: string;
}

export interface AdditionalIncidentDetails {
  vehicleDescription?: string;
  approximateTime?: string;
  witnessOrCctvNote?: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  locationPermissionGranted: boolean;
  sharedWithTrustedContact: boolean;
  sharedChannel?: 'whatsapp' | 'sms' | 'clipboard';
  summaryConfirmedByUser: boolean;
  publicForumOptIn: boolean;
  minorSafeguardActive: boolean;
  timestamp: string;
}

export interface EvidenceNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface IncidentCase {
  caseId: string;
  userId: string;
  transcriptId: string;
  analysis: IncidentAnalysis;
  location?: GeoLocationData;
  additionalDetails?: AdditionalIncidentDetails;
  consent: ConsentRecord;
  evidenceNotes: EvidenceNote[];
  status: CaseWorkflowStatus;
  submittedAt: string;
  updatedAt: string;
}

export interface ForumComment {
  id: string;
  authorId: string;
  authorAlias: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PublicForumPost {
  id: string;
  localityTag: string;
  category: ConcernCategory;
  urgency: UrgencyLevel;
  timeWindow: string;
  sanitizedSummary: string;
  helpfulCount: number;
  corroborations: number;
  comments: ForumComment[];
  createdAt: string;
}

export interface LocationAdvisory {
  localityTag: string;
  reportCount: number;
  totalCorroborations: number;
  topCategories: ConcernCategory[];
  advisoryMessage: string;
}

export interface SupportContact {
  id: string;
  name: string;
  number: string;
  category: 'emergency' | 'women' | 'child' | 'legal' | 'cyber';
  available24x7: boolean;
  description: string;
}

export interface AuditLogEntry {
  id: string;
  actor: 'user' | 'system' | 'reviewer';
  action: string;
  resourceId: string;
  details: string;
  timestamp: string;
}
