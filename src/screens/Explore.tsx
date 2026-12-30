import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { useAudio } from '../components/AudioPlayer';
import { loadExtras, loadIndex } from '../data/loader';
import { useAsync } from '../data/useAsync';
import { setSetting, useSettings } from '../db/repo';
import { getChapterPalette, sampradayas } from '../content/sampradayas';
import { resolveTheme } from '../styles/themes';
import type { PictureEntry } from '../data/types';

type Section = 'sampradayas' | 'mahatmya' | 'audio' | 'gallery';

const sections: Array<{ id: Section; label: string; emoji: string }> = [
  { id: 'sampradayas', label: 'Sampradayas', emoji: '🪷' },
  { id: 'mahatmya', label: 'Gita Mahatmya', emoji: '📜' },
  { id: 'audio', label: 'Audio Chants', emoji: '🎵' },
  { id: 'gallery', label: 'Art & Quotes', emoji: '🎨' },
];

export function ExploreScreen() {
  const params = useParams();
  const nav = useNavigate();
  const audio = useAudio();
  const settings = useSettings();
  const extras = useAsync(loadExtras, []);
  const index = useAsync(loadIndex, []);
  const sec: Section = sections.some((s) => s.id === params.section) ? (params.section as Section) : 'sampradayas';
  const [openMahatmya, setOpenMahatmya] = useState<number | null>(1);
  const [lightbox, setLightbox] = useState<PictureEntry | null>(null);
  const isDark = resolveTheme(
    settings.theme, settings.customThemes, settings.systemLight, settings.systemDark,
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  ).tokens.dark;

  const switchSection = (s: Section) => {
    nav(`/explore/${s}`, { replace: true });
  };

  return (
    <>
      <TopBar
        title="Explore Treasury"
        actions={<Link className="iconbtn" to="/progress" aria-label="Progress"><Icon name="chart" /></Link>}
      />
      <div className="page">
        <div className="chips" style={{ marginTop: 4, marginBottom: 12 }}>
          {sections.map((s) => (
            <button key={s.id} className={'chip' + (sec === s.id ? ' on' : '')} onClick={() => switchSection(s.id)}>
              <span>{s.emoji}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        {sec === 'sampradayas' && (
          <div className="stack">
            <div className="card" style={{ padding: 16, background: 'linear-gradient(135deg, var(--accent-soft), var(--accent2-soft))', border: 0 }}>
              <h2 style={{ fontSize: '1.15rem' }}>Seven Classical Lineages, One Song</h2>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Now enriched with English commentaries from <b>bhagavad-gita.us</b> — including <b>Sri Madhvacharya</b>, <b>Sri Sridhara Swami</b>, <b>Sri Keshava Kashmiri</b>, and <b>Sri Vishvanatha Chakravarthi Thakur</b>! Pick a lineage below to explore verse 2.47 through their eyes.
              </p>
            </div>
            {Object.values(sampradayas).map((samp) => {
              const col = isDark ? samp.colorDark : samp.color;
              const isSelected = settings.lastCommentator === samp.featuredCommentatorId;
              return (
                <div
                  key={samp.id}
                  className="card tcard sampradaya-card"
                  style={{ '--samp-c': col, marginBottom: 0 } as React.CSSProperties}
                >
                  <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                    <div className="samp-glyph" style={{ width: 46, height: 46, fontSize: '1.15rem' }}>{samp.glyph}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '1.08rem' }}>{samp.name}</h3>
                        <span className="samp-tag">{samp.philosophy}</span>
                      </div>
                      <div className="small muted" style={{ marginTop: 2 }}>{samp.era}</div>
                      <p className="small" style={{ margin: '8px 0 12px', lineHeight: 1.6 }}>{samp.summary}</p>
                      {samp.featuredCommentatorId && (
                        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                          <button
                            className="pill-btn"
                            style={{ borderColor: col, color: col }}
                            onClick={async () => {
                              await setSetting('lastCommentator', samp.featuredCommentatorId!);
                              nav('/read/2/47');
                            }}
                          >
                            Read 2.47 with this lineage →
                          </button>
                          <button
                            className="pill-btn"
                            onClick={async () => {
                              await setSetting('lastCommentator', samp.featuredCommentatorId!);
                              toast(`Default commentator set to ${samp.shortName}`);
                            }}
                          >
                            {isSelected ? '✓ Active commentator' : 'Set as default'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sec === 'mahatmya' && (
          <div className="stack">
            <div className="card" style={{ padding: 16, background: 'linear-gradient(135deg, color-mix(in srgb, #ea580c 14%, var(--surface)), color-mix(in srgb, #f59e0b 12%, var(--surface)))' }}>
              <h2 style={{ fontSize: '1.15rem' }}>📜 Gita Mahatmya (Padma Purana)</h2>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Eighteen traditional stories told by Lord Shiva to Parvati, celebrating the wonder and spiritual power of each chapter of the Bhagavad Gita.
              </p>
            </div>
            {extras.loading && <div className="empty">Loading Padma Purana stories…</div>}
            {extras.data?.mahatmya.map((m) => {
              const pal = getChapterPalette(m.chapter);
              const ch = index.data?.chapters.find((c) => c.n === m.chapter);
              const open = openMahatmya === m.chapter;
              return (
                <div
                  key={m.chapter}
                  className="card"
                  style={{ borderLeft: `4px solid ${pal.c1}`, overflow: 'hidden' }}
                >
                  <button
                    style={{ width: '100%', textAlign: 'left', padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 12 }}
                    onClick={() => setOpenMahatmya(open ? null : m.chapter)}
                  >
                    <span style={{ fontSize: '1.35rem' }}>{pal.emoji}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--serif)', fontWeight: 700, fontSize: '1.02rem' }}>
                        Chapter {m.chapter}{ch ? ` · ${ch.translit}` : ''}
                      </div>
                      <div className="small muted">{m.subtitle}</div>
                    </div>
                    <span style={{ width: 20, color: pal.c1, display: 'inline-flex' }}>
                      <Icon name={open ? 'up' : 'down'} />
                    </span>
                  </button>
                  {open && (
                    <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--line)' }}>
                      <div className="textblock" style={{ marginTop: 12 }}>{m.body}</div>
                      <div style={{ marginTop: 12 }}>
                        <Link className="pill-btn" to={`/read/${m.chapter}`} style={{ color: pal.c1, borderColor: pal.c1 }}>
                          Read Chapter {m.chapter} verses →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {sec === 'audio' && (
          <div className="stack">
            <div className="card" style={{ padding: 16, background: 'linear-gradient(135deg, color-mix(in srgb, #0d9488 15%, var(--surface)), color-mix(in srgb, #0284c7 12%, var(--surface)))' }}>
              <h2 style={{ fontSize: '1.15rem' }}>🎵 Complete Sanskrit Gita in Audio</h2>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                All 18 chapters chanted in classical melodies by <b>Sri Vidyabhushana</b> with flute, veena, sitar, and mridanga. Audio stays playing as you read verses!
              </p>
            </div>
            {extras.loading && <div className="empty">Loading audio tracks…</div>}
            <div className="ch-list">
              {extras.data?.audio.map((tr) => {
                const pal = getChapterPalette(tr.chapter);
                const ch = index.data?.chapters.find((c) => c.n === tr.chapter);
                const active = audio.track?.chapter === tr.chapter;
                const isPlaying = active && audio.playing;
                return (
                  <div
                    key={tr.chapter}
                    className="card ch-card"
                    style={{ '--ch-c1': pal.c1, '--ch-c2': pal.c2, ...(active ? { borderColor: pal.c1 } : {}) } as React.CSSProperties}
                  >
                    <button
                      className={'ch-play-mini' + (isPlaying ? ' playing' : '')}
                      style={{ width: 42, height: 42 }}
                      onClick={() => audio.playChapter(tr.chapter)}
                      aria-label={isPlaying ? `Pause chapter ${tr.chapter}` : `Play chapter ${tr.chapter}`}
                    >
                      <Icon name={isPlaying ? 'pause' : 'play'} fill />
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }} onClick={() => audio.playChapter(tr.chapter)} role="button" tabIndex={0}>
                      <div className="t">{pal.emoji} Chapter {tr.chapter}{ch ? ` · ${ch.translit}` : ''}</div>
                      <div className="s">{tr.reciter} · {ch ? `${ch.verses} verses` : 'Sanskrit chant'}</div>
                    </div>
                    <Link className="badge" to={`/read/${tr.chapter}`} style={{ padding: '6px 10px' }}>Read</Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {sec === 'gallery' && (
          <div>
            <div className="section-title" style={{ marginTop: 4 }}>🎨 The Bhagavad Gita in Pictures</div>
            <div className="gallery-grid">
              {extras.data?.pictures.map((pic, i) => (
                <button key={i} className="card gallery-card" onClick={() => setLightbox(pic)}>
                  <img src={pic.url} alt={pic.caption} loading="lazy" />
                  <div className="cap">{pic.caption}</div>
                </button>
              ))}
            </div>

            <div className="section-title">💬 Famous Reflections on the Gita</div>
            <div className="stack">
              {extras.data?.reflections.map((r, i) => (
                <div key={i} className="card reflection-card">
                  <div className="reflection-quote">“{r.quote}”</div>
                  <div className="reflection-author">
                    {r.image && <img className="reflection-avatar" src={r.image} alt={r.author} loading="lazy" />}
                    <span>— {r.author}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox.url} alt={lightbox.caption} onClick={(e) => e.stopPropagation()} />
          <p>{lightbox.caption}</p>
          <button className="btn secondary" onClick={() => setLightbox(null)}>Close</button>
        </div>
      )}
    </>
  );
}
