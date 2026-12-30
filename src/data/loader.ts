import type { GitaIndex, Verse, ChapterCommentary, ExtrasData } from './types';

const base = import.meta.env.BASE_URL + 'data/';
const cache = new Map<string, Promise<unknown>>();

function load<T>(path: string): Promise<T> {
  let p = cache.get(path);
  if (!p) {
    p = fetch(base + path).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${path}`);
      return r.json();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p as Promise<T>;
}

const nn = (n: number) => String(n).padStart(2, '0');
export const loadIndex = () => load<GitaIndex>('index.json');
export const loadChapter = (n: number) => load<Verse[]>(`chapters/${nn(n)}.json`);
export const loadCommentary = (n: number) => load<ChapterCommentary>(`commentary/${nn(n)}.json`);
export const loadExtras = () => load<ExtrasData>('extras.json');

export const allDataPaths = () => {
  const p = ['index.json', 'extras.json'];
  for (let i = 1; i <= 18; i++) p.push(`chapters/${nn(i)}.json`, `commentary/${nn(i)}.json`);
  return p.map((x) => base + x);
};

/** Fetch every data file so the service worker caches it for offline use. */
export async function downloadAll(onProgress: (done: number, total: number) => void) {
  const paths = allDataPaths();
  let done = 0;
  for (const url of paths) {
    await fetch(url);
    onProgress(++done, paths.length);
  }
}

export interface SearchHit {
  verseId: string;
  chapter: number;
  verse: number;
  sa: string;
  tr: string;
  snippet: string;
}

let allChaptersPromise: Promise<Verse[][]> | null = null;
export function loadAllChapters(): Promise<Verse[][]> {
  if (!allChaptersPromise) {
    allChaptersPromise = Promise.all(Array.from({ length: 18 }, (_, i) => loadChapter(i + 1)));
    allChaptersPromise.catch(() => { allChaptersPromise = null; });
  }
  return allChaptersPromise;
}

export async function searchVerses(query: string, preferredTranslator: string, limit = 40): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const chapters = await loadAllChapters();
  const hits: SearchHit[] = [];

  // Exact verse reference check like "2.47" or "2 47" or "2:47"
  const refMatch = q.match(/^(\d{1,2})\s*[.:\s/-]\s*(\d{1,2})$/);
  if (refMatch) {
    const c = Number(refMatch[1]), v = Number(refMatch[2]);
    const found = chapters[c - 1]?.find((x) => x.n === v);
    if (found) {
      const t = found.t.find((x) => x.a === preferredTranslator) ?? found.t.find((x) => x.a.endsWith('english')) ?? found.t[0];
      return [{ verseId: found.id, chapter: c, verse: v, sa: found.sa, tr: found.tr, snippet: t?.t ?? '' }];
    }
  }

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    for (const v of ch) {
      const lead = v.t.find((x) => x.a === preferredTranslator) ?? v.t.find((x) => x.a.endsWith('english')) ?? v.t[0];
      const matchT = lead?.t.toLowerCase().includes(q)
        ? lead
        : v.t.find((x) => x.t.toLowerCase().includes(q));
      const matchTr = v.tr.toLowerCase().includes(q) || v.sa.includes(query.trim()) || v.wm.toLowerCase().includes(q);
      if (matchT || matchTr) {
        hits.push({
          verseId: v.id,
          chapter: i + 1,
          verse: v.n,
          sa: v.sa,
          tr: v.tr,
          snippet: matchT?.t ?? lead?.t ?? '',
        });
        if (hits.length >= limit) return hits;
      }
    }
  }
  return hits;
}

export function parseVerseId(id: string) {
  const [c, v] = id.split('.').map(Number);
  return { c, v };
}
export function compareVerseIds(a?: string, b?: string) {
  if (!a) return 1; if (!b) return -1;
  const x = parseVerseId(a), y = parseVerseId(b);
  return x.c - y.c || x.v - y.v;
}
