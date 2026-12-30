import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSettings } from '../db/repo';
import { toast } from '../components/Toast';
import type { AnchorPos, SelPos } from './anchor';

type Room = ReturnType<typeof import('trystero').joinRoom>;

/** What each participant tells the others about themselves. */
interface PeerState { name: string; color: string; path: string; label: string; muted: boolean; mic: boolean; leader: boolean }
export interface Participant extends PeerState { id: string; speaking: boolean; self?: boolean }
export interface PointerMsg extends AnchorPos { path: string; touch: boolean }
export interface SelMsg extends SelPos { path: string }
export interface LiveEntry { pointer?: PointerMsg & { t: number }; sel?: SelMsg | null }

const APP_ID = 'gita-companion-v1';
const MAX_PEOPLE = 6;
const SPEAK_LEVEL = 0.025;

/** Small pub/sub store for fast-changing pointer data, so the whole app doesn't re-render 20×/second. */
class LiveStore {
  data = new Map<string, LiveEntry>();
  private subs = new Set<() => void>();
  set(id: string, patch: Partial<LiveEntry>) { this.data.set(id, { ...this.data.get(id), ...patch }); this.emit(); }
  remove(id: string) { this.data.delete(id); this.emit(); }
  clear() { this.data.clear(); this.emit(); }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  private emit() { this.subs.forEach((f) => f()); }
}

/** Shared location: reading & explore pages are shared exactly; private pages (journal) only by section. */
export function describePath(path: string): { path: string; label: string } {
  let m: RegExpMatchArray | null;
  if ((m = path.match(/^\/read\/(\d+)\/(\d+)/))) return { path: `/read/${m[1]}/${m[2]}`, label: `Verse ${m[1]}.${m[2]}` };
  if ((m = path.match(/^\/read\/(\d+)/))) return { path: `/read/${m[1]}`, label: `Chapter ${m[1]}` };
  if (path.startsWith('/read')) return { path: '/read', label: 'Chapters' };
  if (path.startsWith('/explore/sampradayas')) return { path: '/explore/sampradayas', label: 'Sampradayas' };
  if (path.startsWith('/explore/mahatmya')) return { path: '/explore/mahatmya', label: 'Gita Mahatmya' };
  if (path.startsWith('/explore/audio')) return { path: '/explore/audio', label: 'Audio Chants' };
  if (path.startsWith('/explore/gallery')) return { path: '/explore/gallery', label: 'Art & Quotes' };
  if (path.startsWith('/explore')) return { path: '/explore', label: 'Explore' };
  if (path.startsWith('/journal')) return { path: '/journal', label: 'Journal' };
  if (path.startsWith('/library')) return { path: '/library', label: 'Library' };
  if (path.startsWith('/progress')) return { path: '/progress', label: 'Progress' };
  if (path.startsWith('/settings')) return { path: '/settings', label: 'Settings' };
  if (path.startsWith('/collab')) return { path: '/collab', label: 'Session' };
  return { path: '/', label: 'Home' };
}
export const followable = (p: string) => p.startsWith('/read') || p.startsWith('/explore') || p === '/';

export function extractSessionCode(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/collab\/([a-z0-9]{4,12})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8);
}

interface CollabCtx {
  status: 'idle' | 'connecting' | 'live';
  code: string | null;
  participants: Participant[];
  me: Participant | null;
  waitingLong: boolean;
  connectionError: string | null;
  audioBlocked: boolean;
  followingId: string | null;
  live: LiveStore;
  join: (code: string) => Promise<boolean>;
  leave: () => void;
  toggleMute: () => void;
  enableMic: () => Promise<boolean>;
  unlockAudio: () => Promise<void>;
  setLeading: (on: boolean) => void;
  follow: (id: string | null) => void;
  sendPointer: (p: PointerMsg | null) => void;
  sendSelection: (s: SelMsg | null) => void;
}
const Ctx = createContext<CollabCtx | null>(null);
export const useCollab = () => useContext(Ctx)!;

export function newSessionCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(r, (b) => abc[b % abc.length]).join('');
}

function relayOverride(): string[] | undefined {
  try {
    const v = localStorage.getItem('gc-relays');
    if (!v) return undefined;
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function CollabProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const here = describePath(location.pathname);

  const [status, setStatus] = useState<CollabCtx['status']>('idle');
  const [code, setCode] = useState<string | null>(null);
  const [peers, setPeers] = useState<Record<string, PeerState>>({});
  const [speaking, setSpeaking] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(false);
  const [mic, setMic] = useState(false);
  const [leading, setLeadingState] = useState(false);
  const [followingId, setFollowingId] = useState<string | null>(null);
  const [waitingLong, setWaitingLong] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const live = useMemo(() => new LiveStore(), []);

  const joinSeq = useRef(0);
  const roomRef = useRef<Room | null>(null);
  const sendState = useRef<(s: PeerState, target?: string) => void>(() => {});
  const sendPtr = useRef<(p: PointerMsg | null) => void>(() => {});
  const sendSel = useRef<(s: SelMsg | null) => void>(() => {});
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const analysers = useRef(new Map<string, { src: MediaStreamAudioSourceNode; an: AnalyserNode }>());
  const audioEls = useRef(new Map<string, HTMLAudioElement>());
  const navByFollow = useRef<string | null>(null);
  const peersRef = useRef(peers); peersRef.current = peers;
  const statusRef = useRef(status); statusRef.current = status;
  const followRef = useRef(followingId); followRef.current = followingId;
  const waitTimer = useRef<number>();
  const lastPtr = useRef(0);
  const pendingPtr = useRef<PointerMsg | null | undefined>(undefined);
  const ptrTimer = useRef<number>();
  const lastSel = useRef('');

  const myState: PeerState = useMemo(() => ({
    name: settings.collabName || 'Reader',
    color: settings.collabColor,
    path: here.path,
    label: here.label,
    muted,
    mic,
    leader: leading,
  }), [settings.collabName, settings.collabColor, here.path, here.label, muted, mic, leading]);
  const myStateRef = useRef(myState); myStateRef.current = myState;

  // Keep microphone track enabled state strictly synced with muted state
  useEffect(() => {
    streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !muted; });
  }, [muted, mic]);

  // Broadcast my state whenever it changes while live
  useEffect(() => {
    if (status === 'live') sendState.current(myState);
  }, [myState, status]);

  // ---------- audio level metering (local + remote) ----------
  const stopMeter = useCallback((id: string) => {
    const prev = analysers.current.get(id);
    if (prev) {
      try { prev.src.disconnect(); prev.an.disconnect(); } catch { /* already disconnected */ }
      analysers.current.delete(id);
    }
  }, []);

  const meter = useCallback((id: string, stream: MediaStream) => {
    const ctx = audioCtx.current;
    if (!ctx || !stream.getAudioTracks().length) return;
    stopMeter(id);
    try {
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      analysers.current.set(id, { src, an });
    } catch { /* ignore unsupported streams */ }
  }, [stopMeter]);

  useEffect(() => {
    if (status !== 'live') return;
    const buf = new Float32Array(512);
    const held: Record<string, number> = {};
    const t = window.setInterval(() => {
      const now = Date.now();
      const next: Record<string, boolean> = {};
      analysers.current.forEach(({ an }, id) => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        if (Math.sqrt(sum / buf.length) > SPEAK_LEVEL) held[id] = now;
        next[id] = now - (held[id] ?? 0) < 400 && !(id === 'self' && muted);
      });
      setSpeaking((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    }, 150);
    return () => clearInterval(t);
  }, [status, muted]);

  const dropPeer = useCallback((id: string) => {
    const next = { ...peersRef.current };
    delete next[id];
    peersRef.current = next;
    setPeers(next);
    live.remove(id);
    stopMeter(id);
    const el = audioEls.current.get(id);
    if (el) {
      el.pause();
      el.srcObject = null;
      el.remove();
      audioEls.current.delete(id);
    }
    if (followRef.current === id) setFollowingId(null);
  }, [live, stopMeter]);

  const leave = useCallback(() => {
    joinSeq.current += 1; // cancel any in-flight join()
    clearTimeout(waitTimer.current);
    clearTimeout(ptrTimer.current);
    pendingPtr.current = undefined;
    lastSel.current = '';
    sendState.current = () => {};
    sendPtr.current = () => {};
    sendSel.current = () => {};

    roomRef.current?.leave().catch(() => {});
    roomRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioEls.current.forEach((el) => { el.pause(); el.srcObject = null; el.remove(); });
    audioEls.current.clear();
    analysers.current.forEach(({ src, an }) => {
      try { src.disconnect(); an.disconnect(); } catch { /* ignore */ }
    });
    analysers.current.clear();
    audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
    live.clear();
    peersRef.current = {};
    setPeers({});
    setSpeaking({});
    setStatus('idle');
    setCode(null);
    setMic(false);
    setMuted(false);
    setLeadingState(false);
    setFollowingId(null);
    setWaitingLong(false);
    setConnectionError(null);
    setAudioBlocked(false);
    document.body.classList.remove('in-collab');
  }, [live]);

  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => () => { leaveRef.current(); }, []);

  const unlockAudio = useCallback(async () => {
    try { await audioCtx.current?.resume(); } catch { /* ignore */ }
    let stillBlocked = false;
    for (const el of audioEls.current.values()) {
      try { await el.play(); } catch { stillBlocked = true; }
    }
    setAudioBlocked(stillBlocked);
    if (!stillBlocked) toast('Session audio enabled');
  }, []);

  const enableMic = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast('Microphone is not supported in this browser');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!roomRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      setMic(true);
      setMuted(false);
      meter('self', stream);
      await roomRef.current.addStream(stream).catch(() => {});
      toast('Microphone enabled');
      return true;
    } catch {
      toast('Microphone permission was denied');
      return false;
    }
  }, [meter]);

  const join = useCallback(async (raw: string): Promise<boolean> => {
    const roomCode = extractSessionCode(raw);
    if (roomCode.length < 4) {
      toast('Enter a valid session code');
      return false;
    }
    if (!window.isSecureContext || !crypto?.subtle) {
      toast('Study together requires HTTPS (or localhost) for encrypted voice');
      return false;
    }

    // Clean up any existing session before starting a new one
    if (roomRef.current || statusRef.current !== 'idle') leave();

    const seq = ++joinSeq.current;
    const isStale = () => joinSeq.current !== seq;

    setStatus('connecting');
    setCode(roomCode);
    setConnectionError(null);
    setAudioBlocked(false);
    document.body.classList.add('in-collab');

    try {
      const CtxCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (CtxCtor) {
        audioCtx.current = new CtxCtor();
        audioCtx.current.resume().catch(() => {});
      }
    } catch {
      audioCtx.current = null;
    }

    // Microphone (optional: if refused or unavailable, you can still listen and enable later)
    let localStream: MediaStream | null = null;
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch {
        localStream = null;
      }
    }

    if (isStale()) {
      localStream?.getTracks().forEach((t) => t.stop());
      return false;
    }

    if (localStream) {
      streamRef.current = localStream;
      setMic(true);
      meter('self', localStream);
    } else {
      setMic(false);
      toast('Microphone unavailable: joined in listen-only mode');
    }

    try {
      const { joinRoom } = await import('trystero');
      if (isStale()) return false;

      const urls = relayOverride();
      const room = joinRoom(
        {
          appId: APP_ID,
          password: `gita:${roomCode}`,
          maxUsers: MAX_PEOPLE,
          ...(urls ? { relayConfig: { urls, redundancy: urls.length } } : {}),
        },
        `room-${roomCode}`,
      );

      if (isStale()) {
        room.leave().catch(() => {});
        return false;
      }

      roomRef.current = room;

      const state = room.makeAction<PeerState>('state');
      const ptr = room.makeAction<PointerMsg | null>('ptr');
      const sel = room.makeAction<SelMsg | null>('sel');
      sendState.current = (s, target) => { state.send(s, target ? { target } : undefined).catch(() => {}); };
      sendPtr.current = (p) => { ptr.send(p).catch(() => {}); };
      sendSel.current = (s) => { sel.send(s).catch(() => {}); };

      state.onMessage((s, { peerId }) => {
        if (roomRef.current !== room) return;
        const prev = peersRef.current[peerId];
        peersRef.current = { ...peersRef.current, [peerId]: s };
        setPeers(peersRef.current);
        setConnectionError(null);
        if (!prev) toast(`${s.name} joined`);
        if (s.leader && !prev?.leader) {
          setLeadingState(false);
          setFollowingId(peerId);
          toast(`${s.name} is leading. Following along`);
        }
        if (!s.leader && prev?.leader && followRef.current === peerId) {
          setFollowingId(null);
        }
      });
      ptr.onMessage((p, { peerId }) => {
        if (roomRef.current !== room) return;
        live.set(peerId, { pointer: p ? { ...p, t: Date.now() } : undefined });
      });
      sel.onMessage((s, { peerId }) => {
        if (roomRef.current !== room) return;
        live.set(peerId, { sel: s });
      });

      room.onPeerJoin(({ peerId }) => {
        if (roomRef.current !== room) return;
        sendState.current(myStateRef.current, peerId);
        if (streamRef.current) room.addStream(streamRef.current, { target: peerId }).catch(() => {});
      }, { replay: true });

      room.onPeerLeave(({ peerId }) => {
        if (roomRef.current !== room) return;
        const p = peersRef.current[peerId];
        if (p) toast(`${p.name} left`);
        dropPeer(peerId);
      });

      room.onPeerStream((stream, { peerId }) => {
        if (roomRef.current !== room) return;
        let el = audioEls.current.get(peerId);
        if (!el) {
          el = document.createElement('audio');
          el.autoplay = true;
          el.setAttribute('playsinline', '');
          el.dataset.peer = peerId;
          document.body.appendChild(el);
          audioEls.current.set(peerId, el);
        }
        el.srcObject = stream;
        el.play().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
        meter(peerId, stream);
      }, { replay: true });

      room.onError((e) => {
        if (roomRef.current !== room) return;
        console.warn('collab:', e.code, e.message);
        if (e.code === 'room-full') {
          setConnectionError('This session is full (maximum 6 readers).');
          toast('Session is full (max 6 people)');
        } else if (e.code === 'relay-failed') {
          setConnectionError('Could not reach signaling relays. Check your internet connection or try Wi-Fi.');
        } else if (e.code === 'peer-connect-failed') {
          setConnectionError('A peer-to-peer connection was blocked by a firewall or strict network. Switching to Wi-Fi usually helps.');
        } else if (e.code === 'decrypt-failed') {
          setConnectionError('Could not verify session encryption. Double-check the session code.');
        }
      });

      await room.ready;
      if (isStale()) return false;

      setStatus('live');
      setWaitingLong(false);
      waitTimer.current = window.setTimeout(() => {
        if (roomRef.current === room && Object.keys(peersRef.current).length === 0) {
          setWaitingLong(true);
        }
      }, 20000);
      return true;
    } catch (err) {
      console.warn('collab join failed:', err);
      if (!isStale()) {
        leave();
        toast('Could not start study session. Check your connection and try again.');
      }
      return false;
    }
  }, [leave, live, meter, dropPeer]);

  useEffect(() => {
    if (Object.keys(peers).length) {
      setWaitingLong(false);
      clearTimeout(waitTimer.current);
    }
  }, [peers]);

  // ---------- follow the leader ----------
  const followedPath = followingId ? peers[followingId]?.path : undefined;
  useEffect(() => {
    if (!followedPath || !followable(followedPath) || followedPath === location.pathname) return;
    navByFollow.current = followedPath;
    navigate(followedPath);
  }, [followedPath]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // navigating yourself while following stops following
    if (!followRef.current) return;
    if (location.pathname === navByFollow.current) {
      navByFollow.current = null;
      return;
    }
    const fp = peersRef.current[followRef.current]?.path;
    if (fp && fp !== location.pathname && followable(location.pathname) && !location.pathname.startsWith('/collab')) {
      setFollowingId(null);
      toast('Stopped following');
    }
  }, [location.pathname]);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const setLeading = useCallback((on: boolean) => {
    setLeadingState(on);
    if (on) setFollowingId(null);
  }, []);

  const follow = useCallback((id: string | null) => {
    setFollowingId(id);
    if (id) {
      const p = peersRef.current[id];
      if (p && followable(p.path)) {
        navByFollow.current = p.path;
        navigate(p.path);
      }
    }
  }, [navigate]);

  // pointer messages: throttle to ~20/s with a trailing send
  const sendPointer = useCallback((p: PointerMsg | null) => {
    if (!roomRef.current) return;
    const now = Date.now();
    pendingPtr.current = p;
    if (now - lastPtr.current >= 50) {
      lastPtr.current = now;
      sendPtr.current(p);
      pendingPtr.current = undefined;
      return;
    }
    clearTimeout(ptrTimer.current);
    ptrTimer.current = window.setTimeout(() => {
      if (pendingPtr.current !== undefined) {
        lastPtr.current = Date.now();
        sendPtr.current(pendingPtr.current);
        pendingPtr.current = undefined;
      }
    }, 50);
  }, []);

  const sendSelection = useCallback((s: SelMsg | null) => {
    if (!roomRef.current) return;
    const k = JSON.stringify(s);
    if (k === lastSel.current) return;
    lastSel.current = k;
    sendSel.current(s);
  }, []);

  const participants: Participant[] = useMemo(
    () => Object.entries(peers).map(([id, s]) => ({ ...s, id, speaking: !!speaking[id] })),
    [peers, speaking],
  );
  const me: Participant | null = status === 'idle' ? null : { ...myState, id: 'self', speaking: !!speaking.self, self: true };

  const value: CollabCtx = {
    status, code, participants, me, waitingLong, connectionError, audioBlocked, followingId, live,
    join, leave, toggleMute, enableMic, unlockAudio, setLeading, follow, sendPointer, sendSelection,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
