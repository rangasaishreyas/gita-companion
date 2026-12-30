import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { loadExtras } from '../data/loader';
import type { AudioTrack } from '../data/types';
import { getChapterPalette } from '../content/sampradayas';

interface AudioCtx {
  track: AudioTrack | null;
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  rate: number;
  playChapter: (chapter: number) => void;
  toggle: () => void;
  seek: (sec: number) => void;
  setRate: (r: number) => void;
  close: () => void;
}

const Ctx = createContext<AudioCtx>({
  track: null, playing: false, loading: false, time: 0, duration: 0, rate: 1,
  playChapter: () => {}, toggle: () => {}, seek: () => {}, setRate: () => {}, close: () => {},
});

export const useAudio = () => useContext(Ctx);

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);

  useEffect(() => {
    loadExtras().then((e) => setTracks(e.audio)).catch(() => {});
  }, []);

  useEffect(() => {
    document.body.classList.toggle('has-audio', !!track);
    return () => { document.body.classList.remove('has-audio'); };
  }, [track]);

  const ensureAudio = () => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'metadata';
      el.addEventListener('timeupdate', () => setTime(el.currentTime));
      el.addEventListener('durationchange', () => setDuration(isFinite(el.duration) ? el.duration : 0));
      el.addEventListener('play', () => { setPlaying(true); setLoading(false); });
      el.addEventListener('pause', () => setPlaying(false));
      el.addEventListener('waiting', () => setLoading(true));
      el.addEventListener('canplay', () => setLoading(false));
      el.addEventListener('ended', () => setPlaying(false));
      audioRef.current = el;
    }
    return audioRef.current;
  };

  const playChapter = async (chapter: number) => {
    let list = tracks;
    if (!list.length) {
      try { list = (await loadExtras()).audio; setTracks(list); } catch { return; }
    }
    const found = list.find((t) => t.chapter === chapter);
    if (!found) return;
    const el = ensureAudio();
    if (track?.chapter === chapter) {
      if (el.paused) el.play().catch(() => {});
      else el.pause();
      return;
    }
    setTrack(found);
    setTime(0);
    setDuration(0);
    setLoading(true);
    el.src = found.url;
    el.playbackRate = rate;
    el.play().catch(() => setLoading(false));
  };

  const toggle = () => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const seek = (sec: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(sec, duration || sec));
    setTime(el.currentTime);
  };

  const setRate = (r: number) => {
    setRateState(r);
    if (audioRef.current) audioRef.current.playbackRate = r;
  };

  const close = () => {
    const el = audioRef.current;
    if (el) { el.pause(); el.src = ''; }
    setTrack(null); setPlaying(false); setTime(0); setDuration(0);
  };

  return (
    <Ctx.Provider value={{ track, playing, loading, time, duration, rate, playChapter, toggle, seek, setRate, close }}>
      {children}
    </Ctx.Provider>
  );
}

const fmt = (s: number) => {
  if (!isFinite(s) || s <= 0) return '0:00';
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

export function AudioBar() {
  const { track, playing, loading, time, duration, rate, toggle, seek, setRate, playChapter, close } = useAudio();
  if (!track) return null;
  const pal = getChapterPalette(track.chapter);
  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;
  const nextRate = rate === 1 ? 1.25 : rate === 1.25 ? 0.85 : 1;

  return (
    <div className="audiobar" style={{ '--ch-c1': pal.c1, '--ch-c2': pal.c2 } as React.CSSProperties} role="region" aria-label="Sanskrit chant audio player">
      <button className="audiobar-play" onClick={toggle} aria-label={playing ? 'Pause chant' : 'Play chant'}>
        <Icon name={playing ? 'pause' : 'play'} fill />
      </button>
      <div className="audiobar-info">
        <div className="audiobar-title">
          <span>{pal.emoji} Chapter {track.chapter} Chant</span>
          <span className="audiobar-time">{loading ? 'Loading…' : `${fmt(time)} / ${fmt(duration)}`}</span>
        </div>
        <div className="audiobar-scrub" onClick={(e) => {
          if (!duration) return;
          const r = e.currentTarget.getBoundingClientRect();
          seek(((e.clientX - r.left) / r.width) * duration);
        }}>
          <div className="audiobar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <button className="audiobar-mini" onClick={() => setRate(nextRate)} title="Playback speed">{rate}x</button>
      {track.chapter < 18 && (
        <button className="audiobar-mini" onClick={() => playChapter(track.chapter + 1)} aria-label="Next chapter chant" title="Next chapter">
          <Icon name="next" />
        </button>
      )}
      <button className="audiobar-mini" onClick={close} aria-label="Close audio player">
        <Icon name="close" />
      </button>
    </div>
  );
}
