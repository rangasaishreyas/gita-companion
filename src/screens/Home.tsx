import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { useAudio } from '../components/AudioPlayer';
import { loadChapter, loadExtras, loadIndex, compareVerseIds } from '../data/loader';
import { useAsync } from '../data/useAsync';
import { useJournal, useNotes, useProgress, useSettings, useHighlights } from '../db/repo';
import { currentMilestone, getChapterPalette } from '../content/sampradayas';
import { streakDays } from './Progress';

const TOTAL = 701;

function verseOfTheDay(chapters: { n: number; verses: number }[], offset = 0) {
  const d = new Date();
  let k = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000) + offset * 37;
  k = Math.abs((k * 2654435761) % TOTAL);
  for (const ch of chapters) { if (k < ch.verses) return { c: ch.n, v: k + 1 }; k -= ch.verses; }
  return { c: 2, v: 47 };
}

export function Home() {
  const nav = useNavigate();
  const audio = useAudio();
  const index = useAsync(loadIndex, []);
  const extras = useAsync(loadExtras, []);
  const settings = useSettings();
  const progress = useProgress();
  const journal = useJournal();
  const notes = useNotes();
  const highlights = useHighlights();

  const [vodOffset, setVodOffset] = useState(0);
  const [refIdx, setRefIdx] = useState(() => new Date().getDate());

  const vod = index.data ? verseOfTheDay(index.data.chapters, vodOffset) : null;
  const vodChapter = useAsync(() => (vod ? loadChapter(vod.c) : Promise.resolve(null)), [vod?.c]);
  const vodVerse = vodChapter.data?.find((x) => x.n === vod?.v);
  const vodText = vodVerse?.t.find((t) => t.a === settings.defaultTranslator) ?? vodVerse?.t.find((t) => t.a.endsWith('english'));
  const vodPal = getChapterPalette(vod?.c ?? 2);

  const read = progress.filter((p) => p.status === 'read').length;
  const revisit = progress.filter((p) => p.status === 'revisit').sort((a, b) => compareVerseIds(a.verseId, b.verseId));
  const last = settings.lastPosition ?? '1.1';
  const [lc, lv] = last.split('.');
  const lastChNum = Number(lc) || 1;
  const lastCh = index.data?.chapters.find((c) => c.n === lastChNum);
  const lastPal = getChapterPalette(lastChNum);
  const { cur: milestone, next: nextMilestone } = currentMilestone(read);
  const streak = streakDays(progress);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const reflections = extras.data?.reflections ?? [];
  const activeRef = reflections.length ? reflections[refIdx % reflections.length] : null;

  const surpriseMe = () => {
    const chs = index.data?.chapters;
    if (!chs?.length) return nav('/read/2/47');
    const pick = chs[Math.floor(Math.random() * chs.length)];
    const v = 1 + Math.floor(Math.random() * pick.verses);
    nav(`/read/${pick.n}/${v}`);
  };

  const pct = useMemo(() => Math.round((read / TOTAL) * 100), [read]);

  return (
    <>
      <TopBar
        title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ fontFamily: 'var(--deva)', color: 'var(--accent)', fontSize: '1.25rem' }}>ॐ</span> Gita Companion</span>}
        actions={<>
          <Link className="iconbtn" to="/progress" aria-label="Reading progress"><Icon name="chart" /></Link>
          <Link className="iconbtn" to="/settings" aria-label="Settings"><Icon name="settings" /></Link>
        </>}
      />
      <div className="page">
        <div className="home-banner">
          <div className="home-banner-top">
            <Link to="/progress" className="milestone-pill">
              <span>{milestone.icon}</span>
              <span>{milestone.title}</span>
            </Link>
            {streak > 0 && (
              <span className="milestone-pill" style={{ color: 'var(--accent)' }}>
                🔥 {streak}d streak
              </span>
            )}
          </div>
          <h1>{greet}</h1>
          <div className="sub">
            Explore 701 verses with <b>9 English Sampradaya commentaries</b>, Sanskrit audio chants, and Padma Purana stories.
          </div>
          <div className="home-quick-actions">
            <button className="pill-btn" onClick={surpriseMe}>
              <Icon name="shuffle" /> Surprise verse
            </button>
            <button className="pill-btn" onClick={() => audio.playChapter(lastChNum)}>
              <Icon name={audio.playing && audio.track?.chapter === lastChNum ? 'pause' : 'music'} />
              Ch. {lastChNum} chant
            </button>
            <Link className="pill-btn" to="/explore/sampradayas">
              <Icon name="sparkles" /> 7 Sampradayas
            </Link>
          </div>
        </div>

        <Link
          to={`/read/${lc}/${lv}`}
          className="card continue"
          style={{ '--ch-c1': lastPal.c1, '--ch-c2': lastPal.c2 } as React.CSSProperties}
        >
          <div className="k">
            <span>{lastPal.emoji}</span>
            <span>{settings.lastPosition ? 'Continue your journey' : 'Begin your journey'}</span>
          </div>
          <div className="v">Verse {last}{lastCh ? ` · ${lastCh.translit}` : ''}</div>
          <div className="small" style={{ opacity: .9, marginTop: 3 }}>
            {read} of {TOTAL} verses read ({pct}%){nextMilestone ? ` · ${nextMilestone.min - read} to ${nextMilestone.title}` : ''}
          </div>
          <div className="bar"><i style={{ width: `${Math.max(read ? 2 : 0, (read / TOTAL) * 100)}%` }} /></div>
        </Link>

        {vod && vodVerse && (
          <>
            <div className="section-title">
              <span>✨ Verse of the day</span>
              <span className="spacer" />
              <button className="btn ghost" style={{ minHeight: 28, fontSize: '.8rem' }} onClick={() => setVodOffset((x) => x + 1)}>
                <Icon name="shuffle" /> Shuffle
              </button>
            </div>
            <Link
              to={`/read/${vod.c}/${vod.v}`}
              className="card vod"
              style={{ display: 'block', '--ch-c1': vodPal.c1, '--ch-c2': vodPal.c2 } as React.CSSProperties}
            >
              <div className="vod-head">
                <span className="badge" style={{ background: `color-mix(in srgb, ${vodPal.c1} 15%, var(--surface-2))`, color: vodPal.c1 }}>
                  {vodPal.emoji} Gita {vod.c}.{vod.v}
                </span>
                <span className="small muted">{vodPal.mood}</span>
              </div>
              <div className="sa">{vodVerse.sa.replace(/।।[\d.]+।।/, '॥')}</div>
              {vodText && <div className="en">{vodText.t}</div>}
            </Link>
          </>
        )}

        <div className="section-title">🌈 Explore the treasury</div>
        <div className="explore-grid">
          <Link to="/explore/sampradayas" className="explore-tile" style={{ '--t1': '#4338ca', '--t2': '#7c3aed' } as React.CSSProperties}>
            <span className="tile-emoji">🪷</span>
            <span className="tile-title">Sampradayas</span>
            <span className="tile-sub">Compare 7+ classical lineages</span>
          </Link>
          <Link to="/explore/mahatmya" className="explore-tile" style={{ '--t1': '#ea580c', '--t2': '#f59e0b' } as React.CSSProperties}>
            <span className="tile-emoji">📜</span>
            <span className="tile-title">Gita Mahatmya</span>
            <span className="tile-sub">18 Padma Purana stories</span>
          </Link>
          <Link to="/explore/audio" className="explore-tile" style={{ '--t1': '#0d9488', '--t2': '#0284c7' } as React.CSSProperties}>
            <span className="tile-emoji">🎵</span>
            <span className="tile-title">Sanskrit Audio</span>
            <span className="tile-sub">18 chanted chapters</span>
          </Link>
          <Link to="/explore/gallery" className="explore-tile" style={{ '--t1': '#be185d', '--t2': '#ec4899' } as React.CSSProperties}>
            <span className="tile-emoji">🎨</span>
            <span className="tile-title">Art & Quotes</span>
            <span className="tile-sub">Paintings & reflections</span>
          </Link>
        </div>

        <div className="section-title">Your practice</div>
        <div className="stats">
          <Link to="/progress" className="card stat" style={{ '--stat-c': '#ea580c' } as React.CSSProperties}>
            <span className="stat-ico">🔥</span>
            <b>{streak}</b>
            <span>day streak</span>
          </Link>
          <Link to="/library" className="card stat" style={{ '--stat-c': '#0d9488' } as React.CSSProperties}>
            <span className="stat-ico">🖍️</span>
            <b>{notes.length + highlights.length}</b>
            <span>notes & highlights</span>
          </Link>
          <Link to="/journal" className="card stat" style={{ '--stat-c': '#7c3aed' } as React.CSSProperties}>
            <span className="stat-ico">📓</span>
            <b>{journal.length}</b>
            <span>journal entries</span>
          </Link>
        </div>

        {activeRef && (
          <>
            <div className="section-title">
              <span>💬 Echoes of the Gita</span>
              <span className="spacer" />
              <button className="btn ghost" style={{ minHeight: 28, fontSize: '.8rem' }} onClick={() => setRefIdx((i) => i + 1)}>
                Next quote →
              </button>
            </div>
            <div className="card reflection-card">
              <div className="reflection-quote">“{activeRef.quote}”</div>
              <div className="reflection-author">
                {activeRef.image && <img className="reflection-avatar" src={activeRef.image} alt={activeRef.author} loading="lazy" />}
                <span>— {activeRef.author}</span>
              </div>
            </div>
          </>
        )}

        {revisit.length > 0 && (
          <>
            <div className="section-title">To revisit</div>
            <div className="card list">
              {revisit.slice(0, 4).map((r) => (
                <Link key={r.verseId} to={`/read/${r.verseId.replace('.', '/')}`}>
                  <span className="dot revisit" /><span style={{ fontFamily: 'var(--serif)', fontWeight: 700 }}>Verse {r.verseId}</span>
                  <span className="spacer" /><span className="muted small">{new Date(r.updatedAt).toLocaleDateString()}</span>
                </Link>
              ))}
              {revisit.length > 4 && <Link to="/progress"><span className="muted small">See all {revisit.length}</span></Link>}
            </div>
          </>
        )}

        <div className="section-title">Together & Reflect</div>
        <div className="stack">
          <Link to="/collab" className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16 }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name="users" /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--serif)', fontWeight: 700 }}>Study together</div>
              <div className="small muted">Voice chat and explore verses live with friends</div>
            </div>
            <span style={{ width: 18, color: 'var(--muted)', display: 'inline-flex' }}><Icon name="next" /></span>
          </Link>

          <Link to="/journal/new" className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16 }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent2-soft)', color: 'var(--accent-2)', display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name="journal" /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--serif)', fontWeight: 700 }}>Write in your journal</div>
              <div className="small muted">{journal[0] ? `Last entry ${journal[0].date}` : 'What stayed with you today?'}</div>
            </div>
            <span style={{ width: 18, color: 'var(--muted)', display: 'inline-flex' }}><Icon name="next" /></span>
          </Link>
        </div>
      </div>
    </>
  );
}
