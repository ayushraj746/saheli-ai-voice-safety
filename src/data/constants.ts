import { ConcernCategory, GeoLocationData, PublicForumPost, SupportContact } from '../types/saheli';

export const VERIFIED_HELPLINES: SupportContact[] = [
  {
    id: 'erss-112',
    name: 'National Emergency Response (ERSS)',
    number: '112',
    category: 'emergency',
    available24x7: true,
    description: 'Immediate police, fire, and medical dispatch across India.',
  },
  {
    id: 'wh-181',
    name: 'National Women Helpline',
    number: '181',
    category: 'women',
    available24x7: true,
    description: '24/7 crisis support, counseling, shelter, and One Stop Centre guidance.',
  },
  {
    id: 'ch-1098',
    name: 'Childline India (Under 18)',
    number: '1098',
    category: 'child',
    available24x7: true,
    description: 'Dedicated protection and support for children and minors under 18.',
  },
  {
    id: 'cyber-1930',
    name: 'National Cyber Crime Helpline',
    number: '1930',
    category: 'cyber',
    available24x7: true,
    description: 'Online harassment, morphed images, impersonation, and digital threats.',
  },
  {
    id: 'nalsa-15100',
    name: 'NALSA Legal Aid Helpline',
    number: '15100',
    category: 'legal',
    available24x7: false,
    description: 'Free legal advice, rights information, and legal aid referrals.',
  },
];

export const INDIAN_LOCATION_PRESETS: GeoLocationData[] = [
  {
    latitude: 25.6127,
    longitude: 85.1155,
    accuracyMeters: 25,
    addressLabel: 'Boring Road Crossing, Patna, Bihar',
    localityTag: 'Boring Road, Patna',
    source: 'preset',
    updatedAt: new Date().toISOString(),
  },
  {
    latitude: 28.6304,
    longitude: 77.2177,
    accuracyMeters: 20,
    addressLabel: 'Connaught Place Metro Gate, New Delhi',
    localityTag: 'Connaught Place, New Delhi',
    source: 'preset',
    updatedAt: new Date().toISOString(),
  },
  {
    latitude: 19.076,
    longitude: 72.8777,
    accuracyMeters: 25,
    addressLabel: 'Bandra West Station Area, Mumbai, Maharashtra',
    localityTag: 'Bandra West, Mumbai',
    source: 'preset',
    updatedAt: new Date().toISOString(),
  },
  {
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 20,
    addressLabel: 'MG Road Junction, Bengaluru, Karnataka',
    localityTag: 'MG Road, Bengaluru',
    source: 'preset',
    updatedAt: new Date().toISOString(),
  },
  {
    latitude: 26.8467,
    longitude: 80.9462,
    accuracyMeters: 25,
    addressLabel: 'Hazratganj Chauraha, Lucknow, Uttar Pradesh',
    localityTag: 'Hazratganj, Lucknow',
    source: 'preset',
    updatedAt: new Date().toISOString(),
  },
];

export const DEMO_INCIDENT_SCENARIOS = [
  {
    id: 'stalking-hinglish',
    label: 'Stalking (Hinglish)',
    sampleText:
      'Um ek ladka pichhle 15 minute se matlab Boring Road par mera peecha kar raha hai, black bike par hai, main abhi ek shop ke paas ruki hoon.',
  },
  {
    id: 'harassment-en',
    label: 'Harassment in Transit (English)',
    sampleText:
      'Uh someone repeatedly blocked my way and basically made unwelcome comments near the bus stop this evening.',
  },
  {
    id: 'domestic-hi',
    label: 'Domestic Distress (Hinglish)',
    sampleText:
      'Ghar mein kalesh aur dhamki mil rahi hai, mujhe safe legal aur helpline options ke baare mein jaankari chahiye.',
  },
  {
    id: 'cyber-hinglish',
    label: 'Online Harassment (Hinglish)',
    sampleText:
      'Unknown account se fake profile aur dhamki bhare messages aa rahe hain, screenshots mere paas hain.',
  },
];

export const SEED_FORUM_POSTS: PublicForumPost[] = [
  {
    id: 'FRM-101',
    localityTag: 'Boring Road, Patna',
    category: 'stalking',
    urgency: 'high',
    timeWindow: 'Evening (7:00 PM – 9:00 PM)',
    sanitizedSummary:
      'Repeated two-wheeler following reported near main crossing during evening commute hours. Stay near well-lit shops.',
    helpfulCount: 11,
    corroborations: 4,
    comments: [
      {
        id: 'CMT-1',
        authorId: 'SEED-MEMBER-14',
        authorAlias: 'Community Member #14',
        text: 'Medical stores near the crossing stay open till 10 PM—good safe spot to wait for pickup.',
        createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'FRM-102',
    localityTag: 'Boring Road, Patna',
    category: 'harassment',
    urgency: 'medium',
    timeWindow: 'Evening (6:30 PM – 8:30 PM)',
    sanitizedSummary:
      'Unwanted verbal harassment reported near auto stand in the evening. Prefer shared transit or populated stops.',
    helpfulCount: 8,
    corroborations: 3,
    comments: [],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'FRM-103',
    localityTag: 'Connaught Place, New Delhi',
    category: 'harassment',
    urgency: 'medium',
    timeWindow: 'Night (8:00 PM – 10:00 PM)',
    sanitizedSummary:
      'Persistent blocking near outer circle subway exit reported after 8 PM.',
    helpfulCount: 6,
    corroborations: 2,
    comments: [],
    createdAt: new Date(Date.now() - 43200000).toISOString(),
  },
];

export const CATEGORY_LABELS: Record<ConcernCategory, string> = {
  harassment: 'Harassment',
  stalking: 'Stalking',
  threats: 'Threats & Coercion',
  domestic_abuse: 'Domestic Abuse',
  immediate_danger: 'Immediate Danger',
  general_support: 'General Support',
};
