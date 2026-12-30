// Downloads public-domain gita/gita + vedicscriptures + bhagavad-gita.us datasets and splits them per chapter.
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://raw.githubusercontent.com/gita/gita/main/data/';
const FILES = ['chapters.json', 'verse.json', 'translation.json', 'commentary.json', 'authors.json'];
const CACHE = '.cache';
const OUT = 'public/data';

async function get(name) {
  const p = path.join(CACHE, name);
  try { await access(p); } catch {
    console.log('downloading', name);
    const r = await fetch(BASE + name);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    await writeFile(p, Buffer.from(await r.arrayBuffer()));
  }
  return JSON.parse(await readFile(p, 'utf8'));
}

const clean = (s) => (s ?? '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const stripNum = (s) => clean(s).replace(/^[।\s]*\d+(\.\d+)*[।\s]*/, '').trim();

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…');
}

function htmlToParagraphs(html) {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  return s
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim())
    .filter(Boolean)
    .join('\n\n');
}

// Commentary text in gita/gita has lost paragraph breaks and (for Sivananda) commas became "?".
function cleanCommentary(raw, lang) {
  let s = stripNum(raw).replace(/^(व्याख्या|Commentary)?\s*[-—]+\s*/, '');
  if (lang === 'english') {
    s = s.replace(/\?(?=\s+[a-z\u0900-\u097F(])/g, ',');
    s = s.replace(/\.?Commentary\s+/, '\n\nCommentary\n');
    s = s.replace(/([a-z\)][.!?;])([A-Z])/g, '$1\n\n$2');
    s = s.replace(/([a-z])([A-Z][a-z]+ )/g, (m, a, b) => a + '.\n\n' + b);
  } else {
    s = s.replace(/([।?!])(?=[^\s।\d'"’”)])/g, '$1 ');
  }
  return s.trim();
}

await mkdir(CACHE, { recursive: true });
await mkdir(path.join(OUT, 'chapters'), { recursive: true });
await mkdir(path.join(OUT, 'commentary'), { recursive: true });

const [chapters, verses, translations, commentaries] = await Promise.all(FILES.map(get));

const verseById = new Map(verses.map((v) => [v.id, v]));
const verseByCV = new Map(verses.map((v) => [`${v.chapter_number}.${v.verse_number}`, v]));
const usedT = new Map(), usedC = new Map();
const tByVerse = new Map(), cByVerse = new Map();

const addTranslation = (verseId, entry) => {
  const list = tByVerse.get(verseId) ?? tByVerse.set(verseId, []).get(verseId);
  if (!list.some((x) => x.a === entry.a)) list.push(entry);
};
const addCommentary = (verseId, entry) => {
  const list = cByVerse.get(verseId) ?? cByVerse.set(verseId, []).get(verseId);
  if (!list.some((x) => x.a === entry.a)) list.push(entry);
};

for (const t of translations) {
  const v = verseById.get(t.verse_id); if (!v) continue;
  const key = `${t.author_id}:${t.lang}`;
  usedT.set(key, { id: key, author: t.authorName, lang: t.lang });
  addTranslation(v.id, { a: key, t: stripNum(t.description) });
}
for (const c of commentaries) {
  const v = verseById.get(c.verse_id); if (!v) continue;
  const key = `${c.author_id}:${c.lang}`;
  usedC.set(key, { id: key, author: c.authorName, lang: c.lang });
  addCommentary(v.id, { a: key, t: cleanCommentary(c.description, c.lang) });
}

// ---- second source: vedicscriptures/bhagavad-gita-data (GPL-3), English commentaries + Prabhupada ----
const VS = 'https://raw.githubusercontent.com/vedicscriptures/bhagavad-gita-data/main/data/';
await mkdir(path.join(CACHE, 'vs'), { recursive: true });
async function getVs(c, v) {
  const p = path.join(CACHE, 'vs', `${c}_${v}.json`);
  try { return JSON.parse(await readFile(p, 'utf8')); } catch {}
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`${VS}${c}/${v}/index.json`);
    if (r.ok) { const txt = await r.text(); await writeFile(p, txt); return JSON.parse(txt); }
    if (r.status === 404) return null;
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
  }
  throw new Error(`vs ${c}.${v} failed`);
}
/** Long single-paragraph prose → paragraphs of a few sentences each. */
function paragraphs(s) {
  const sentences = s.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["'’”)]*\s*|[^.!?]+$/g) ?? [s];
  const out = []; let cur = '';
  for (const x of sentences) { cur += x; if (cur.length > 450) { out.push(cur.trim()); cur = ''; } }
  if (cur.trim()) out.push(cur.trim());
  return out.join('\n\n');
}
const vsT = [{ key: 'prabhu', field: 'et', id: 'vs-prabhu:english', author: 'A.C. Bhaktivedanta Swami Prabhupada' }];
const vsC = [
  { key: 'sankar', field: 'et', id: 'vs-sankar:english', author: 'Sri Shankaracharya (tr. Gambhirananda)' },
  { key: 'raman', field: 'et', id: 'vs-raman:english', author: 'Sri Ramanujacharya (tr. Adidevananda)' },
  { key: 'abhinav', field: 'et', id: 'vs-abhinav:english', author: 'Sri Abhinavagupta' },
  { key: 'prabhu', field: 'ec', id: 'vs-prabhu:english', author: 'A.C. Bhaktivedanta Swami Prabhupada (purport)' },
];
const jobs = verses.map((v) => [v.chapter_number, v.verse_number, v.id]);
let vsHits = 0;
for (let i = 0; i < jobs.length; i += 8) {
  const batch = await Promise.all(jobs.slice(i, i + 8).map(([c, v, id]) => getVs(c, v).then((d) => [id, d])));
  for (const [id, d] of batch) {
    if (!d) continue; vsHits++;
    for (const s of vsT) {
      const t = d[s.key]?.[s.field]; if (!t?.trim()) continue;
      usedT.set(s.id, { id: s.id, author: s.author, lang: 'english' });
      addTranslation(id, { a: s.id, t: stripNum(t) });
    }
    for (const s of vsC) {
      const t = d[s.key]?.[s.field]; if (!t?.trim() || /^no commentary\.?$/i.test(stripNum(t))) continue;
      usedC.set(s.id, { id: s.id, author: s.author, lang: 'english' });
      addCommentary(id, { a: s.id, t: paragraphs(stripNum(t)) });
    }
  }
  if (i % 160 === 0) console.log(`vedicscriptures: ${Math.min(i + 8, jobs.length)}/${jobs.length}`);
}
console.log('vedicscriptures verses merged:', vsHits);

// ---- third source: bhagavad-gita.us (4 Vaishnava Sampradayas + Gaudiya + Mahatmya + Audio + Reflections) ----
await mkdir(path.join(CACHE, 'bgus'), { recursive: true });
async function getBgusPosts() {
  const p = path.join(CACHE, 'bgus', 'posts.json');
  try { return JSON.parse(await readFile(p, 'utf8')); } catch {}
  const all = [];
  let page = 1, totalPages = 1;
  while (page <= totalPages) {
    console.log(`downloading bhagavad-gita.us page ${page}/${totalPages}`);
    const r = await fetch(`https://www.bhagavad-gita.us/wp-json/wp/v2/posts?per_page=100&page=${page}`);
    if (!r.ok) throw new Error(`bgus page ${page}: ${r.status}`);
    totalPages = Number(r.headers.get('x-wp-totalpages') || 1);
    all.push(...(await r.json()));
    page++;
  }
  await writeFile(p, JSON.stringify(all));
  return all;
}

const bgusPosts = await getBgusPosts();

// Map bhagavad-gita.us heading → commentator id & metadata
const bgusCommentators = [
  { match: /vis[hv]?[vw]anatha\s+c[ha]*kravart/i, id: 'bgus-vishvanatha:english', author: 'Sri Vishvanatha Chakravarthi Thakur', sampradaya: 'Gaudiya Sampradaya' },
  { match: /sridhara\s+swami/i, id: 'bgus-sridhara:english', author: 'Sri Sridhara Swami', sampradaya: 'Rudra Sampradaya' },
  { match: /madhvacharya/i, id: 'bgus-madhva:english', author: 'Sri Madhvacharya', sampradaya: 'Brahma Sampradaya' },
  { match: /keshava\s+kashmiri/i, id: 'bgus-keshava:english', author: 'Sri Keshava Kashmiri', sampradaya: 'Kumara Sampradaya' },
  // Gap-fill existing English commentators if missing on a verse
  { match: /ramanuja/i, id: 'vs-raman:english', author: 'Sri Ramanujacharya (tr. Adidevananda)', sampradaya: 'Sri Sampradaya' },
  { match: /shankaracharya/i, id: 'vs-sankar:english', author: 'Sri Adi Shankaracharya (tr. Gambhirananda)', sampradaya: 'Advaita Sampradaya' },
  { match: /abhinavagupta/i, id: 'vs-abhinav:english', author: 'Sri Abhinavagupta', sampradaya: 'Kaula Tantra Sampradaya' },
  { match: /prabhupada/i, id: 'vs-prabhu:english', author: 'A.C. Bhaktivedanta Swami Prabhupada (purport)', sampradaya: 'Gaudiya Sampradaya' },
];

const isNoComment = (txt) =>
  !txt ||
  txt.length < 20 ||
  /did not comment (on|upon) this (sloka|verse)/i.test(txt) ||
  /^no commentary\.?$/i.test(txt);

// Chapter 1 in bhagavad-gita.us uses Prabhupada's 46-verse numbering vs standard 47-verse numbering.
function mapBgusToGitaVerses(c, v1, v2) {
  if (c !== 1) {
    const out = [];
    for (let v = v1; v <= v2; v++) out.push(v);
    return out;
  }
  const ch1Map = {
    '28-28': [28],
    '29-29': [29, 30],
    '30-30': [31],
    '31-31': [32],
    '32-35': [33, 34, 35, 36],
    '36-36': [37],
    '37-38': [38, 39],
  };
  const k = `${v1}-${v2}`;
  if (ch1Map[k]) return ch1Map[k];
  if (v1 >= 39) {
    const out = [];
    for (let v = v1; v <= v2; v++) out.push(v + 1);
    return out;
  }
  const out = [];
  for (let v = v1; v <= v2; v++) out.push(v);
  return out;
}

const bgusHits = new Map();
for (const p of bgusPosts) {
  const m = p.slug.match(/^bhagavad-gita-(\d+)-(\d+)(?:-(\d+))?$/);
  if (!m) continue;
  const c = Number(m[1]), v1 = Number(m[2]), v2 = m[3] ? Number(m[3]) : v1;
  const targetVerses = mapBgusToGitaVerses(c, v1, v2);
  const isRange = targetVerses.length > 1;
  const rangeNote = isRange ? `Commentary covering verses ${c}.${targetVerses[0]}–${c}.${targetVerses[targetVerses.length - 1]}\n\n` : '';

  const parts = p.content.rendered.split(/<span[^>]*class="headingz"[^>]*>/i);
  for (let i = 1; i < parts.length; i++) {
    const idx = parts[i].indexOf('</span>');
    if (idx < 0) continue;
    const heading = decodeEntities(parts[i].slice(0, idx).replace(/<[^>]+>/g, '')).trim();
    const spec = bgusCommentators.find((x) => x.match.test(heading));
    if (!spec) continue;
    let body = htmlToParagraphs(parts[i].slice(idx + 7));
    body = body.replace(/^(\d+\.\d+(\s*[-–—]\s*\d+\.\d+)?)\s+/, '').trim();
    if (isNoComment(body)) continue;

    // Split very long single paragraphs into comfortable reading chunks
    const formatted = body
      .split('\n\n')
      .map((para) => (para.length > 700 ? paragraphs(para) : para))
      .join('\n\n');
    const finalText = isRange && !/^(Texts?\s+\d|Verses?\s+\d)/i.test(formatted) ? rangeNote + formatted : formatted;

    for (const vn of targetVerses) {
      const vObj = verseByCV.get(`${c}.${vn}`);
      if (!vObj) continue;
      if (!usedC.has(spec.id)) usedC.set(spec.id, { id: spec.id, author: spec.author, lang: 'english' });
      const existingList = cByVerse.get(vObj.id) ?? [];
      if (!existingList.some((x) => x.a === spec.id)) {
        addCommentary(vObj.id, { a: spec.id, t: finalText });
        bgusHits.set(spec.id, (bgusHits.get(spec.id) ?? 0) + 1);
      }
    }
  }
}
console.log('bhagavad-gita.us commentaries merged:', Object.fromEntries(bgusHits));

// ---- Extract extras from bhagavad-gita.us: Gita Mahatmya, Reflections, Audio, Pictures ----
const wordToNum = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
};

const mahatmya = bgusPosts
  .filter((p) => p.slug.startsWith('gita-mahatmya-chapter-'))
  .map((p) => {
    const word = p.slug.replace('gita-mahatmya-chapter-', '');
    const chapter = wordToNum[word] ?? 0;
    const body = htmlToParagraphs(p.content.rendered);
    const lines = body.split('\n\n');
    const firstLine = lines[0] ?? '';
    const hasSubtitle = /glories of chapter/i.test(firstLine);
    return {
      chapter,
      title: decodeEntities(p.title.rendered).trim(),
      subtitle: hasSubtitle ? firstLine.replace(/\n/g, ' ') : `The Glories of Chapter ${chapter} (Padma Purana)`,
      body: (hasSubtitle ? lines.slice(1) : lines).join('\n\n'),
    };
  })
  .filter((m) => m.chapter >= 1 && m.chapter <= 18)
  .sort((a, b) => a.chapter - b.chapter);

const refPost = bgusPosts.find((p) => p.slug === 'famous-reflections-on-the-bhagavad-gita');
const reflections = [];
if (refPost) {
  const html = refPost.content.rendered;
  const blocks = html.split(/<p>/i).slice(1);
  let pendingImg = '';
  for (const b of blocks) {
    const imgM = b.match(/<img[^>]+src="([^"]+)"/i);
    if (imgM) pendingImg = imgM[1].replace(/^http:/, 'https:');
    const text = decodeEntities(b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim();
    if (!text || text.length < 30) continue;
    const colon = text.indexOf(':');
    if (colon > 2 && colon < 45) {
      reflections.push({
        author: text.slice(0, colon).trim(),
        quote: text.slice(colon + 1).trim(),
        image: pendingImg || undefined,
      });
      pendingImg = '';
    }
  }
}

const audioPost = bgusPosts.find((p) => p.slug === 'the-bhagavad-gita-in-audio-sanskrit');
const audio = [];
if (audioPost) {
  const matches = [...audioPost.content.rendered.matchAll(/\{\s*name:\s*"([^"]+)"[^}]*mp3:\s*"([^"]+)"/g)];
  matches.forEach((m, idx) => {
    audio.push({
      chapter: idx + 1,
      title: m[1].replace(/^\d+\.\s*/, ''),
      reciter: 'Sri Vidyabhushana',
      url: Buffer.from(m[2], 'base64').toString().replace(/^http:/, 'https:'),
    });
  });
}

const pictureCaptions = [
  'Krishna guides Arjuna’s chariot onto the field of Kurukshetra',
  'The eternal soul passes through childhood, youth, and old age',
  'Seeing the Supersoul equally present in all living beings',
  'Arjuna beholds the awe-inspiring Universal Cosmic Form (Vishwarupa)',
  'The senses are like horses; the mind is the reins; intelligence the charioteer',
  'Krishna reveals His four-armed Narayana form to Arjuna',
  'The three modes of material nature — Sattva, Rajas, and Tamas',
  'The upside-down cosmic banyan tree (Ashvattha) of Chapter 15',
  'Devotion offered with love — a leaf, a flower, a fruit, or water',
  'Surrendering all anxieties unto the Supreme Lord',
  'Krishna and Arjuna in timeless dialogue on the battlefield',
];
const picPost = bgusPosts.find((p) => p.slug === 'the-bhagavad-gita-in-pictures');
const pictures = picPost
  ? [...picPost.content.rendered.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((m, i) => ({
      url: m[1].replace(/^http:/, 'https:'),
      caption: pictureCaptions[i] ?? `Bhagavad Gita Illustration ${i + 1}`,
    }))
  : [];

await writeFile(
  path.join(OUT, 'extras.json'),
  JSON.stringify({ source: 'bhagavad-gita.us', mahatmya, reflections, audio, pictures }),
);
console.log(`extras: mahatmya=${mahatmya.length}, reflections=${reflections.length}, audio=${audio.length}, pictures=${pictures.length}`);

// Order commentators cleanly: English classical sampradayas first, then Hindi, then Sanskrit
const preferredOrder = [
  'vs-sankar:english',
  'vs-raman:english',
  'bgus-madhva:english',
  'bgus-sridhara:english',
  'bgus-keshava:english',
  'bgus-vishvanatha:english',
  'vs-abhinav:english',
  'vs-prabhu:english',
  '16:english',
];
const commentatorsList = [...usedC.values()].sort((a, b) => {
  const ia = preferredOrder.indexOf(a.id), ib = preferredOrder.indexOf(b.id);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  const langRank = { english: 0, hindi: 1, sanskrit: 2 };
  return (langRank[a.lang] ?? 9) - (langRank[b.lang] ?? 9) || a.author.localeCompare(b.author);
});

const index = {
  source: 'github.com/gita/gita (Unlicense) + github.com/vedicscriptures/bhagavad-gita-data (GPL-3.0) + bhagavad-gita.us',
  chapters: chapters.sort((a, b) => a.chapter_number - b.chapter_number).map((c) => ({
    n: c.chapter_number, name: c.name, translit: c.name_transliterated, meaning: c.name_meaning,
    summary: clean(c.chapter_summary), summaryHi: clean(c.chapter_summary_hindi), verses: c.verses_count,
  })),
  translators: [...usedT.values()],
  commentators: commentatorsList,
};
await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index));

let total = 0;
for (const ch of index.chapters) {
  const vs = verses.filter((v) => v.chapter_number === ch.n).sort((a, b) => a.verse_number - b.verse_number);
  total += vs.length;
  const chOut = vs.map((v) => ({
    n: v.verse_number, id: `${ch.n}.${v.verse_number}`,
    sa: clean(v.text).replace(/\n\n/g, '\n').replace(/(उवाच|ुवाच)[ \t]*(?=[^\s।])/g, '$1\n').replace(/।(?=[^\s।\d])/g, '।\n'),
    tr: clean(v.transliteration), wm: clean(v.word_meanings),
    t: tByVerse.get(v.id) ?? [],
  }));
  const cOut = Object.fromEntries(vs.map((v) => [v.verse_number, cByVerse.get(v.id) ?? []]));
  const nn = String(ch.n).padStart(2, '0');
  await writeFile(path.join(OUT, 'chapters', `${nn}.json`), JSON.stringify(chOut));
  await writeFile(path.join(OUT, 'commentary', `${nn}.json`), JSON.stringify(cOut));
}
console.log(`chapters: ${index.chapters.length}, verses: ${total}, translators: ${usedT.size}, commentators: ${commentatorsList.length}`);
