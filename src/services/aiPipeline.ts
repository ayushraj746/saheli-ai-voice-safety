import { ConcernCategory, IncidentAnalysis, LanguageCode, UrgencyLevel } from '../types/saheli';

export function cleanSpeechFillers(rawText: string): string {
  const cleaned = rawText
    .replace(/\b(um+|uh+|er+|ah+|hmm+|like,|you know,|basically|actually|matlab|woh kya hai ki)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();
  return cleaned || rawText.trim();
}

export function sanitizeForPublicForum(rawText: string): string {
  return rawText
    .replace(/(\+?91[-\s]?)?[6-9]\d{9}/g, '[phone redacted]')
    .replace(/[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4}/gi, '[vehicle redacted]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email redacted]')
    .replace(/\b(mera naam|my name is|naam)\s+[a-zA-Z\u0900-\u097F]+/gi, '[identity redacted]')
    .trim();
}

export function detectLanguage(text: string): LanguageCode {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';

  const hinglishRegex =
    /\b(hai|hain|mera|meri|mujhe|peecha|kar|raha|rahi|ghar|dhamki|madad|batao|kya|nahi|abhi|wala|tha|thi|kalesh|bike)\b/i;
  if (hinglishRegex.test(text)) return 'hinglish';

  return 'en';
}

export function classifyConcern(text: string): {
  category: ConcernCategory;
  urgency: UrgencyLevel;
  confidence: number;
} {
  const lower = text.toLowerCase();

  if (/\b(knife|weapon|attack right now|kill|chaku|maar|bachao|abhi attack|goli)\b/i.test(lower)) {
    return { category: 'immediate_danger', urgency: 'critical', confidence: 0.94 };
  }
  if (/\b(peecha|follow|following|stalk|bike|ghar tak)\b/i.test(lower)) {
    return { category: 'stalking', urgency: 'high', confidence: 0.91 };
  }
  if (/\b(dhamki|threat|blackmail|extort|harm|hurt|fake profile|online)\b/i.test(lower)) {
    return { category: 'threats', urgency: 'high', confidence: 0.88 };
  }
  if (/\b(ghar mein|husband|in-laws|domestic|abuse|kalesh|marpeet|sasural)\b/i.test(lower)) {
    return { category: 'domestic_abuse', urgency: 'high', confidence: 0.87 };
  }
  if (/\b(harass|unwanted|eve teasing|inappropriate|badtameezi|ganda|blocked my way)\b/i.test(lower)) {
    return { category: 'harassment', urgency: 'medium', confidence: 0.86 };
  }

  return { category: 'general_support', urgency: 'low', confidence: 0.79 };
}

export function buildFactualSummary(cleanedText: string, category: ConcernCategory): string {
  const normalized = cleanedText.trim().replace(/\s+/g, ' ');
  if (!normalized) return 'No details provided.';
  const excerpt = normalized.length > 180 ? `${normalized.slice(0, 177)}...` : normalized;
  return `User reported a ${category.replace('_', ' ')} concern: "${excerpt}"`;
}

export function getClarifyingQuestions(category: ConcernCategory): string[] {
  switch (category) {
    case 'stalking':
      return [
        'Are you currently inside or next to a safe, open, well-lit public place or shop?',
        'Would you like to attach a vehicle description or landmark on the next step?',
      ];
    case 'domestic_abuse':
      return [
        'Is it safe for you to read and listen on your phone right now?',
        'Would you prefer confidential legal aid (15100) or One Stop Centre / helpline details (181)?',
      ];
    case 'immediate_danger':
      return ['Can you dial 112 immediately or move toward security/people?'];
    case 'threats':
      return ['Do you have preserved messages, call logs, or screenshots with timestamps?'];
    default:
      return ['Would you like to add a vehicle number, time, or witness note on the next screen?'];
  }
}

export async function runIncidentAnalysis(rawText: string): Promise<IncidentAnalysis> {
  const cleaned = cleanSpeechFillers(rawText);
  const detectedLanguage = detectLanguage(cleaned);
  const { category, urgency, confidence } = classifyConcern(cleaned);
  const summary = buildFactualSummary(cleaned, category);
  const clarifyingQuestions = getClarifyingQuestions(category);

  return {
    detectedLanguage,
    category,
    urgency,
    rawTranscript: rawText.trim(),
    transcript: cleaned,
    summary,
    confidence,
    clarifyingQuestions,
    userConfirmed: false,
  };
}

export function getSupportRecommendations(category: ConcernCategory, isMinor: boolean): {
  title: string;
  detail: string;
  actionLabel?: string;
  telNumber?: string;
}[] {
  const recs: { title: string; detail: string; actionLabel?: string; telNumber?: string }[] = [];

  if (isMinor) {
    recs.push({
      title: 'Childline 1098 Safeguarding',
      detail: 'Minor safeguarding mode is active. Childline 1098 provides specialized child protection and confidential support.',
      actionLabel: 'Call 1098',
      telNumber: '1098',
    });
  }

  if (category === 'immediate_danger' || category === 'stalking') {
    recs.push({
      title: 'Immediate Police Assistance — Dial 112',
      detail: 'Move to a well-lit public space or open shop and dial 112 if you need urgent police help.',
      actionLabel: 'Call 112',
      telNumber: '112',
    });
  }

  recs.push({
    title: 'Women Helpline & One Stop Centre — Dial 181',
    detail: '24/7 support for women in distress, including counseling, shelter guidance, and legal/medical referrals.',
    actionLabel: 'Call 181',
    telNumber: '181',
  });

  if (category === 'threats' || category === 'harassment') {
    recs.push({
      title: 'Cyber Crime & Digital Evidence — Dial 1930',
      detail: 'Keep original screenshots, URLs, and call logs intact. Cyber helpline 1930 assists with online abuse and threats.',
      actionLabel: 'Call 1930',
      telNumber: '1930',
    });
  }

  recs.push({
    title: 'Free Legal Aid & Zero FIR Info — Dial 15100',
    detail: 'Under BNSS Section 173, a Zero FIR can be registered at any police station and transferred to the relevant jurisdiction. NALSA 15100 offers free legal guidance.',
    actionLabel: 'Call 15100',
    telNumber: '15100',
  });

  return recs;
}

export function answerLegalCompanionQuestion(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('zero fir') || q.includes('police') || q.includes('fir')) {
    return 'Under Bharatiya Nagarik Suraksha Sanhita (BNSS) Section 173, a cognizable offense can be reported at any police station (Zero FIR) and forwarded to the jurisdiction concerned, or via 112.';
  }
  if (q.includes('evidence') || q.includes('screenshot') || q.includes('proof')) {
    return 'Preserve original timestamps, chat/profile screenshots, call records, and exact location details without altering files. Do not confront an aggressor alone.';
  }
  if (q.includes('minor') || q.includes('18') || q.includes('child')) {
    return 'For anyone under 18, Childline 1098 and child protection safeguards apply, keeping sensitive personal details minimized.';
  }
  if (q.includes('181') || q.includes('sakhi') || q.includes('shelter')) {
    return 'Helpline 181 connects women with 24/7 support, counseling, and One Stop Centre (Sakhi) assistance for medical, legal, and temporary shelter guidance.';
  }
  return 'You can dial 112 for urgent police/emergency response, 181 for 24/7 women support, 1930 for online abuse, or 15100 for free legal aid.';
}
