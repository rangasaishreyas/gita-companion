import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { Ring } from '../components/Ring';
import { Sheet } from '../components/Sheet';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { useAudio } from '../components/AudioPlayer';
import { loadChapter, loadExtras, loadIndex, searchVerses, type SearchHit } from '../data/loader';
import { useAsync } from '../data/useAsync';
import { useProgress, setChapterStatus, useSettings } from '../db/repo';
import { getChapterPalette } from '../content/sampradayas';

export function useStatusMap() {
  const progress = useProgress();
  return useMemo(() => new Map(progress.map((p) => [p.verseId, p.status])), [progress]);
}

export function ChapterList() {
  const nav = useNavigate();
  const audio = useAudio();
  const index = useAsync(loadIndex, []);
  const settings = useSettings();
  const status = useStatusMap();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = q.trim();
    if (!trimmed) { setHits([]); setSearching(false); return; }
    setSearching(true);
    let dead = false;
    const t = window.setTimeout(() => {
      searchVerses(trimmed, settings.defaultTranslator, 30)
        .then((res) => { if (!dead) { setHits(res); setSearching(false); } })
        .catch(() => { if (!dead) setSearching(false); });
    }, 180);
    return () => { dead = true; clearTimeout(t); };
  }, [q, settings.defaultTranslator]);

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && hits.length === 1) {
      nav(`/read/${hits[0].chapter}/${hits[0].verse}`);
    }
  };

  return (
    <>
      <TopBar title="Bhagavad Gita" actions={
        <Link className="iconbtn" to="/explore/audio" aria-label="Sanskrit audio chants" title="Audio chants">
          <Icon name="music" />
        </Link>
      } />
      <div className="page">
        <div className="search" style={{ margin: '6px 0 12px' }}>
          <Icon name="search" />
          <input
            className="field"
            placeholder="Jump to verse (e.g. 2.47) or search words (karma, mind, peace)…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onSearchKey}
          />
          {q && (
            <button
              aria-label="Clear search"
              onClick={() => setQ('')}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 28, height: 28, display: 'grid', placeItems: 'center', color: 'var(--muted)' }}
            >
              <Icon name="close" />
            </button>
          )}
        </div>

        {q.trim() ? (
          <div>
            <div className="section-title" style={{ marginTop: 8 }}>
              {searching ? 'Searching 701 verses…' : `${hits.length} ${hits.length === 1 ? 'verse' : 'verses'} found`}
            </div>
            <div className="card">
              {hits.map((h) => {
                const pal = getChapterPalette(h.chapter);
                return (
                  <Link
                    key={h.verseId}
                    to={`/read/${h.chapter}/${h.verse}`}
                    className="vrow"
                    style={{ '--ch-c1': pal.c1 } as React.CSSProperties}
                  >
                    <span className="n">{h.verseId}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="sa-mini">{h.sa.split('\n')[0]}</div>
                      <div className="p">{h.snippet}</div>
                    </div>
                  </Link>
                );
              })}
              {!searching && hits.length === 0 && (
                <div className="empty">No verses matched “{q}”. Try a word like <b>dharma</b>, <b>devotion</b>, or a verse number like <b>2.47</b>.</div>
              )}
            </div>
          </div>
        ) : (
          <>
            <p className="muted small" style={{ margin: '2px 4px 12px' }}>
              18 chapters · 701 verses · 9 English Sampradaya commentaries · Sanskrit chants
            </p>
            <div className="ch-list">
              {index.data?.chapters.map((ch) => {
                let read = 0, revisit = 0;
                for (let v = 1; v <= ch.verses; v++) {
                  const s = status.get(`${ch.n}.${v}`);
                  if (s === 'read') read++; else if (s === 'revisit') revisit++;
                }
                const pal = getChapterPalette(ch.n);
                const isPlaying = audio.playing && audio.track?.chapter === ch.n;
                return (
                  <div
                    key={ch.n}
                    className="card ch-card"
                    style={{ '--ch-c1': pal.c1, '--ch-c2': pal.c2 } as React.CSSProperties}
                  >
                    <Link to={`/read/${ch.n}`} style={{ display: 'flex', gap: 14, alignItems: 'center', flex: 1, minWidth: 0 }}>
                      <div className="ch-badge-ring">
                        <Ring value={read / ch.verses} color={pal.c1}>
                          <span style={{ fontFamily: 'var(--serif)', fontWeight: 700, color: pal.c1 }}>{ch.n}</span>
                        </Ring>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="t">
                          <span>{pal.emoji}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ch.translit}</span>
                        </div>
                        <div className="mood">{pal.mood}</div>
                        <div className="s">
                          {ch.verses} verses · {read} read{revisit ? ` · ${revisit} to revisit` : ''}
                        </div>
                      </div>
                    </Link>
                    <button
                      className={'ch-play-mini' + (isPlaying ? ' playing' : '')}
                      aria-label={isPlaying ? `Pause chapter ${ch.n} chant` : `Listen to chapter ${ch.n} Sanskrit chant`}
                      title="Listen to Sanskrit chant"
                      onClick={(e) => { e.stopPropagation(); audio.playChapter(ch.n); }}
                    >
                      <Icon name={isPlaying ? 'pause' : 'play'} fill />
                    </button>
                  </div>
                );
              })}
              {index.loading && <div className="empty">Loading chapters…</div>}
            </div>
            <p className="muted small" style={{ textAlign: 'center', margin: '20px 0' }}>
              Sources: gita/gita · vedicscriptures · bhagavad-gita.us
            </p>
          </>
        )}
      </div>
    </>
  );
}

export function ChapterScreen() {
  const c = Number(useParams().c);
  const audio = useAudio();
  const index = useAsync(loadIndex, []);
  const extras = useAsync(loadExtras, []);
  const verses = useAsync(() => loadChapter(c), [c]);
  const settings = useSettings();
  const status = useStatusMap();
  const [more, setMore] = useState(false);
  const [overviewTab, setOverviewTab] = useState<'summary' | 'mahatmya'>('summary');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [menu, setMenu] = useState(false);

  const ch = index.data?.chapters.find((x) => x.n === c);
  const mahatmya = extras.data?.mahatmya.find((m) => m.chapter === c);
  const pal = getChapterPalette(c);
  const read = verses.data?.filter((v) => status.get(v.id) === 'read').length ?? 0;
  const firstUnread = verses.data?.find((v) => status.get(v.id) !== 'read');
  const isPlaying = audio.playing && audio.track?.chapter === c;

  return (
    <>
      <TopBar back="/read" title={ch ? `Chapter ${c}` : ''} actions={<button className="iconbtn" aria-label="Chapter actions" onClick={() => setMenu(true)}><Icon name="more" fill /></button>} />
      <div className="page" style={{ '--ch-c1': pal.c1, '--ch-c2': pal.c2 } as React.CSSProperties}>
        {ch && (
          <>
            <div className="ch-hero" data-emoji={pal.emoji}>
              <div className="sa">{ch.name}</div>
              <h1>{ch.n}. {ch.translit}</h1>
              <div className="meaning">{ch.meaning} · {pal.mood}</div>
              <div className="ch-hero-actions">
                {firstUnread && (
                  <Link className="ch-hero-btn" to={`/read/${c}/${firstUnread.n}`}>
                    <Icon name="book" /> {read ? `Continue (${read}/${ch.verses})` : 'Begin Chapter'}
                  </Link>
                )}
                <button className="ch-hero-btn ghost" onClick={() => audio.playChapter(c)}>
                  <Icon name={isPlaying ? 'pause' : 'play'} fill />
                  {isPlaying ? 'Pause chant' : 'Listen in Sanskrit'}
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 16, marginTop: 14 }}>
              <div className="row" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
                <div className="seg">
                  <button className={overviewTab === 'summary' ? 'on' : ''} onClick={() => { setOverviewTab('summary'); setMore(false); }}>
                    Summary
                  </button>
                  {mahatmya && (
                    <button className={overviewTab === 'mahatmya' ? 'on' : ''} onClick={() => { setOverviewTab('mahatmya'); setMore(false); }}>
                      📜 Gita Mahatmya
                    </button>
                  )}
                </div>
                <span className="spacer" />
                {overviewTab === 'summary' && (
                  <div className="seg">
                    <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
                    <button className={lang === 'hi' ? 'on' : ''} onClick={() => setLang('hi')}>हि</button>
                  </div>
                )}
              </div>

              {overviewTab === 'summary' ? (
                <>
                  <div className={'summary' + (more ? '' : ' clamp')} lang={lang} style={lang === 'hi' ? { fontFamily: 'var(--deva)' } : undefined}>
                    {lang === 'en' ? ch.summary : ch.summaryHi}
                  </div>
                  <button className="btn ghost" style={{ paddingLeft: 0, minHeight: 34 }} onClick={() => setMore(!more)}>
                    {more ? 'Show less' : 'Read full summary'}
                  </button>
                </>
              ) : mahatmya ? (
                <>
                  <div className="small" style={{ color: pal.c1, fontWeight: 700, marginBottom: 6 }}>
                    {mahatmya.subtitle}
                  </div>
                  <div className={'summary' + (more ? '' : ' clamp')}>
                    {mahatmya.body}
                  </div>
                  <button className="btn ghost" style={{ paddingLeft: 0, minHeight: 34 }} onClick={() => setMore(!more)}>
                    {more ? 'Show less' : 'Read full Padma Purana story'}
                  </button>
                </>
              ) : null}
            </div>

            <div className="row" style={{ margin: '16px 4px 10px' }}>
              <Ring value={read / ch.verses} size={36} stroke={3.5} color={pal.c1} />
              <span className="small muted"><b>{read}</b> of {ch.verses} verses read</span>
              <span className="spacer" />
              <span className="small muted">{Math.round((read / ch.verses) * 100)}%</span>
            </div>
          </>
        )}

        <div className="card">
          {verses.data?.map((v) => {
            const lead = v.t.find((t) => t.a === settings.defaultTranslator) ?? v.t[0];
            const s = status.get(v.id);
            return (
              <Link to={`/read/${c}/${v.n}`} className="vrow" key={v.n}>
                <span className={'dot ' + (s ?? '')} title={s ?? 'unread'} />
                <span className="n">{v.id}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="sa-mini">{v.sa.split('\n')[0]}</div>
                  <div className="p" lang={lead?.a.endsWith('hindi') ? 'hi' : 'en'}>{lead?.t}</div>
                </div>
              </Link>
            );
          })}
          {verses.loading && <div className="empty">Loading verses…</div>}
        </div>
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title={`Chapter ${c}`}>
        <div className="stack">
          <button className="btn block" onClick={async () => { await setChapterStatus(c, ch!.verses, 'read'); setMenu(false); toast('Chapter marked as read 🎉'); }}>Mark whole chapter read</button>
          <button className="btn secondary block" onClick={async () => { await setChapterStatus(c, ch!.verses, 'revisit'); setMenu(false); toast('Chapter added to revisit'); }}>Mark whole chapter to revisit</button>
          <button className="btn secondary block" onClick={async () => { await setChapterStatus(c, ch!.verses, 'unread'); setMenu(false); toast('Chapter marked unread'); }}>Mark whole chapter unread</button>
        </div>
      </Sheet>
    </>
  );
}
