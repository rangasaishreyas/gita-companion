export interface SampradayaMeta {
  id: string;
  name: string;
  shortName: string;
  philosophy: string;
  color: string;
  colorDark: string;
  glyph: string;
  era: string;
  summary: string;
  featuredCommentatorId?: string;
}

export const sampradayas: Record<string, SampradayaMeta> = {
  advaita: {
    id: 'advaita',
    name: 'Advaita Sampradaya',
    shortName: 'Advaita',
    philosophy: 'Non-Dualism',
    color: '#4338ca',
    colorDark: '#818cf8',
    glyph: 'ॐ',
    era: '8th c. CE',
    summary: 'Founded by Adi Shankaracharya; reads the Gita as the revelation of non-dual Self-knowledge (Atman = Brahman), where selfless action purifies the mind for liberating wisdom.',
    featuredCommentatorId: 'vs-sankar:english',
  },
  sri: {
    id: 'sri',
    name: 'Sri Sampradaya',
    shortName: 'Sri · Vishishtadvaita',
    philosophy: 'Qualified Non-Dualism',
    color: '#be185d',
    colorDark: '#f472b6',
    glyph: 'श्री',
    era: '11th–12th c. CE',
    summary: 'Expounded by Sri Ramanujacharya; sees souls and the universe as the living body of Narayana, culminating in loving devotion (bhakti) and complete surrender (sharanagati).',
    featuredCommentatorId: 'vs-raman:english',
  },
  brahma: {
    id: 'brahma',
    name: 'Brahma Sampradaya',
    shortName: 'Brahma · Dvaita',
    philosophy: 'Realist Dualism',
    color: '#d97706',
    colorDark: '#fbbf24',
    glyph: 'हंस',
    era: '13th c. CE',
    summary: 'Taught by Sri Madhvacharya; emphasizes the eternal distinction between the Supreme Lord Vishnu and individual souls, grounding the Gita in crisp Vedic logic and devotion.',
    featuredCommentatorId: 'bgus-madhva:english',
  },
  rudra: {
    id: 'rudra',
    name: 'Rudra Sampradaya',
    shortName: 'Rudra · Sridhara',
    philosophy: 'Devotional Vedanta',
    color: '#dc2626',
    colorDark: '#f87171',
    glyph: 'दीप',
    era: '14th c. CE',
    summary: 'Sri Sridhara Swami’s celebrated Subodhini commentary harmonizes Advaitic insight with warm, heartfelt Vaishnava devotion — revered across almost every lineage.',
    featuredCommentatorId: 'bgus-sridhara:english',
  },
  kumara: {
    id: 'kumara',
    name: 'Kumara Sampradaya',
    shortName: 'Kumara · Dvaitadvaita',
    philosophy: 'Difference & Non-Difference',
    color: '#0d9488',
    colorDark: '#2dd4bf',
    glyph: 'पद्म',
    era: '15th c. CE',
    summary: 'Represented by Sri Keshava Kashmiri Bhatta in the Nimbarka lineage; sees the soul as simultaneously one with and distinct from Krishna, like rays from the sun.',
    featuredCommentatorId: 'bgus-keshava:english',
  },
  gaudiya: {
    id: 'gaudiya',
    name: 'Gaudiya Sampradaya',
    shortName: 'Gaudiya Bhakti',
    philosophy: 'Inconceivable Oneness & Difference',
    color: '#ea580c',
    colorDark: '#fb923c',
    glyph: 'रस',
    era: '17th–20th c. CE',
    summary: 'Illuminated by Sri Vishvanatha Chakravarthi Thakur and A.C. Bhaktivedanta Swami Prabhupada; highlights sweet, personal loving service (bhakti-rasa) to Sri Krishna as the crown of the Gita.',
    featuredCommentatorId: 'bgus-vishvanatha:english',
  },
  kaula: {
    id: 'kaula',
    name: 'Kaula Tantra · Kashmir Shaivism',
    shortName: 'Kashmir Shaivism',
    philosophy: 'Recognition of Consciousness',
    color: '#7e22ce',
    colorDark: '#c084fc',
    glyph: 'शिव',
    era: '10th–11th c. CE',
    summary: 'Sri Abhinavagupta’s poetic Gita-artha-sangraha reads the battlefield inwardly as the human psyche, where supreme awareness transforms every experience into freedom.',
    featuredCommentatorId: 'vs-abhinav:english',
  },
  modern: {
    id: 'modern',
    name: 'Modern Vedanta & Synthesis',
    shortName: 'Modern Vedanta',
    philosophy: 'Integral & Practical Yoga',
    color: '#059669',
    colorDark: '#34d399',
    glyph: 'योग',
    era: '20th c. CE',
    summary: 'Clear, practical commentaries by Swami Sivananda, Swami Chinmayananda, and Swami Ramsukhdas written for everyday life, meditation, and self-inquiry.',
    featuredCommentatorId: '16:english',
  },
};

export interface CommentatorMeta {
  sampradaya: SampradayaMeta;
  shortLabel: string;
  isNewFromBgus?: boolean;
  tagline: string;
}

const byId: Record<string, { samp: keyof typeof sampradayas; short: string; isNew?: boolean; tagline: string }> = {
  'vs-sankar:english': { samp: 'advaita', short: 'Shankaracharya', tagline: 'Classic Advaita bhashya (tr. Gambhirananda)' },
  '14:sanskrit': { samp: 'advaita', short: 'Shankaracharya', tagline: 'Original Sanskrit Advaita bhashya' },
  '3:sanskrit': { samp: 'advaita', short: 'Anandagiri', tagline: 'Sub-commentary on Adi Shankara' },
  '12:sanskrit': { samp: 'advaita', short: 'Madhusudana Saraswati', tagline: 'Gudhartha Dipika — Advaita + Bhakti synthesis' },
  '6:sanskrit': { samp: 'advaita', short: 'Neelakantha', tagline: 'Classical Sanskrit gloss' },
  '4:sanskrit': { samp: 'advaita', short: 'Dhanapati', tagline: 'Bhashyotkarsha Dipika' },

  'vs-raman:english': { samp: 'sri', short: 'Ramanuja', tagline: 'Sri Sampradaya · Vishishtadvaita (tr. Adidevananda)' },
  '7:sanskrit': { samp: 'sri', short: 'Ramanuja', tagline: 'Original Sanskrit Gita Bhashya' },
  '9:sanskrit': { samp: 'sri', short: 'Vedanta Desika', tagline: 'Tatparya Chandrika on Ramanuja' },

  'bgus-madhva:english': { samp: 'brahma', short: 'Madhvacharya', isNew: true, tagline: 'Brahma Sampradaya · Gita Bhashya & Tatparya' },
  '5:sanskrit': { samp: 'brahma', short: 'Madhvacharya', tagline: 'Original Sanskrit Dvaita commentary' },
  '11:sanskrit': { samp: 'brahma', short: 'Jayatirtha', tagline: 'Prameya Dipika on Madhvacharya' },

  'bgus-sridhara:english': { samp: 'rudra', short: 'Sridhara Swami', isNew: true, tagline: 'Rudra Sampradaya · Subodhini commentary' },
  '8:sanskrit': { samp: 'rudra', short: 'Sridhara Swami', tagline: 'Original Sanskrit Subodhini' },
  '15:sanskrit': { samp: 'rudra', short: 'Vallabhacharya', tagline: 'Tattvadipika · Pushtimarga' },
  '13:sanskrit': { samp: 'rudra', short: 'Purushottamji', tagline: 'Amritatarangini · Shuddhadvaita' },

  'bgus-keshava:english': { samp: 'kumara', short: 'Keshava Kashmiri', isNew: true, tagline: 'Kumara Sampradaya · Tattva Prakashika' },

  'bgus-vishvanatha:english': { samp: 'gaudiya', short: 'Vishvanatha Chakravarthi', isNew: true, tagline: 'Gaudiya Sampradaya · Sarartha Varshini' },
  'vs-prabhu:english': { samp: 'gaudiya', short: 'Prabhupada', tagline: 'Gaudiya Sampradaya · Bhagavad-gita As It Is' },

  'vs-abhinav:english': { samp: 'kaula', short: 'Abhinavagupta', tagline: 'Kashmir Shaivism · Gita-artha-sangraha' },
  '10:sanskrit': { samp: 'kaula', short: 'Abhinavagupta', tagline: 'Original Sanskrit Kashmir Shaivism commentary' },

  '16:english': { samp: 'modern', short: 'Swami Sivananda', tagline: 'Practical Integral Yoga & Vedanta' },
  '1:hindi': { samp: 'modern', short: 'Swami Ramsukhdas', tagline: 'Sadhak Sanjivani (Hindi)' },
  '2:hindi': { samp: 'modern', short: 'Swami Chinmayananda', tagline: 'The Holy Geeta (Hindi)' },
};

export function getCommentatorMeta(id: string, fallbackAuthor: string): CommentatorMeta {
  const m = byId[id];
  if (m) {
    return {
      sampradaya: sampradayas[m.samp],
      shortLabel: m.short,
      isNewFromBgus: m.isNew,
      tagline: m.tagline,
    };
  }
  return {
    sampradaya: sampradayas.modern,
    shortLabel: fallbackAuthor.replace(/^(Sri|Swami|Shri) /, ''),
    tagline: 'Classical commentary',
  };
}

export interface ChapterPalette {
  c1: string;
  c2: string;
  mood: string;
  emoji: string;
}

/** 18 distinct illuminated manuscript palettes — one for each chapter of the Gita. */
export const chapterPalettes: Record<number, ChapterPalette> = {
  1:  { c1: '#c2410c', c2: '#ea580c', mood: 'The Battlefield & The Question', emoji: '🏹' },
  2:  { c1: '#d97706', c2: '#f59e0b', mood: 'Wisdom of the Eternal Self', emoji: '☀️' },
  3:  { c1: '#e11d48', c2: '#f97316', mood: 'Action Without Chains', emoji: '🔥' },
  4:  { c1: '#0d9488', c2: '#06b6d4', mood: 'Timeless Lineage of Knowledge', emoji: '🪔' },
  5:  { c1: '#059669', c2: '#10b981', mood: 'Inner Freedom in Action', emoji: '🌿' },
  6:  { c1: '#7c3aed', c2: '#a855f7', mood: 'Mastering the Restless Mind', emoji: '🪷' },
  7:  { c1: '#2563eb', c2: '#0284c7', mood: 'Seeing the Thread Behind All Things', emoji: '💎' },
  8:  { c1: '#4338ca', c2: '#6366f1', mood: 'Journey Beyond Time', emoji: '🌌' },
  9:  { c1: '#be185d', c2: '#ec4899', mood: 'The Royal Secret of Love', emoji: '👑' },
  10: { c1: '#b45309', c2: '#eab308', mood: 'Splendor in Every Wonder', emoji: '🦚' },
  11: { c1: '#6d28d9', c2: '#db2777', mood: 'Beholding the Cosmic Vision', emoji: '✨' },
  12: { c1: '#e11d48', c2: '#fb7185', mood: 'The Path of the Loving Heart', emoji: '❤️' },
  13: { c1: '#0f766e', c2: '#14b8a6', mood: 'The Field & Its Witness', emoji: '🌾' },
  14: { c1: '#9333ea', c2: '#3b82f6', mood: 'Dancing Beyond the Three Gunas', emoji: '🌈' },
  15: { c1: '#15803d', c2: '#65a30d', mood: 'The Upside-Down Cosmic Tree', emoji: '🌳' },
  16: { c1: '#b91c1c', c2: '#f59e0b', mood: 'Light & Shadow Within Us', emoji: '⚖️' },
  17: { c1: '#0369a1', c2: '#14b8a6', mood: 'The Three Colors of Faith', emoji: '🕊️' },
  18: { c1: '#c2410c', c2: '#7c3aed', mood: 'Freedom, Surrender & Courage', emoji: '🕉️' },
};

export const getChapterPalette = (n: number): ChapterPalette =>
  chapterPalettes[n] ?? chapterPalettes[1];

export interface Milestone {
  min: number;
  title: string;
  icon: string;
  color: string;
}

export const milestones: Milestone[] = [
  { min: 0, title: 'Curious Seeker', icon: '🌱', color: '#10b981' },
  { min: 10, title: 'Kurukshetra Listener', icon: '🏹', color: '#f97316' },
  { min: 47, title: 'Chapter One Complete', icon: '🔥', color: '#ea580c' },
  { min: 119, title: 'Steady Wisdom', icon: '🪷', color: '#8b5cf6' },
  { min: 250, title: 'Karma Yogi', icon: '☀️', color: '#eab308' },
  { min: 450, title: 'Cosmic Visionary', icon: '✨', color: '#ec4899' },
  { min: 701, title: 'Gita Complete!', icon: '👑', color: '#6366f1' },
];

export function currentMilestone(readCount: number) {
  let cur = milestones[0];
  let next: Milestone | null = milestones[1];
  for (let i = 0; i < milestones.length; i++) {
    if (readCount >= milestones[i].min) {
      cur = milestones[i];
      next = milestones[i + 1] ?? null;
    }
  }
  return { cur, next };
}
