import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { useCollab, newSessionCode, extractSessionCode, followable } from '../collab/CollabProvider';
import { Avatar } from '../collab/PresenceBar';
import { useSettings, setSetting } from '../db/repo';

const palette = ['#ea580c', '#e11d48', '#be185d', '#7c3aed', '#2563eb', '#0d9488', '#15803d', '#d97706'];

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback below */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function CollabScreen() {
  const { code: rawLinkCode } = useParams();
  const linkCode = rawLinkCode ? extractSessionCode(rawLinkCode) : '';
  const nav = useNavigate();
  const c = useCollab();
  const s = useSettings();
  const [name, setName] = useState(s.collabName);
  const [joinCode, setJoinCode] = useState(linkCode);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (s.collabName && !name) setName(s.collabName);
  }, [s.collabName]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (linkCode) setJoinCode(linkCode);
  }, [linkCode]);

  const ensureName = async () => {
    const n = name.trim();
    if (!n) { toast('Add your name first'); return false; }
    if (n !== s.collabName) await setSetting('collabName', n);
    return true;
  };

  const start = async () => {
    if (busy || !(await ensureName())) return;
    setBusy(true);
    try {
      const code = newSessionCode();
      const ok = await c.join(code);
      if (ok) nav('/collab', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  const joinIt = async (overrideCode?: string) => {
    if (busy) return;
    const code = extractSessionCode(overrideCode ?? joinCode);
    if (code.length < 4) { toast('Enter a valid session code'); return; }
    if (!(await ensureName())) return;
    setBusy(true);
    try {
      const ok = await c.join(code);
      if (ok) nav('/collab', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  const link = c.code ? `${location.origin}${location.pathname}#/collab/${c.code}` : '';
  const share = async () => {
    const data = { title: 'Read the Gita with me', text: `Join my Gita study session (code ${c.code})`, url: link };
    try {
      if (navigator.share) await navigator.share(data);
      else toast((await copyText(link)) ? 'Invite link copied' : 'Copy failed — share the code directly');
    } catch { /* user cancelled share sheet */ }
  };

  const copyLink = async () => {
    toast((await copyText(link)) ? 'Invite link copied' : 'Copy failed — select and copy the code');
  };

  const copyCode = async () => {
    if (!c.code) return;
    toast((await copyText(c.code)) ? `Code ${c.code} copied` : 'Copy failed');
  };

  if (c.status !== 'idle' && c.me) {
    const everyone = [c.me, ...c.participants];
    const invitedOther = linkCode && linkCode !== c.code;
    return (
      <>
        <TopBar back="/" title="Study together" />
        <div className="page">
          {invitedOther && (
            <div className="card collab-alert" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <b>Switch to session {linkCode}?</b>
                <div className="small muted">You’re currently in session {c.code}.</div>
              </div>
              <button className="btn" style={{ minHeight: 36, padding: '0 14px' }} disabled={busy} onClick={() => joinIt(linkCode)}>
                Switch
              </button>
            </div>
          )}

          {c.audioBlocked && (
            <div className="card collab-alert" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <b>Browser paused voice audio</b>
                <div className="small muted">Tap to hear everyone in the session.</div>
              </div>
              <button className="btn" style={{ minHeight: 36, padding: '0 14px' }} onClick={c.unlockAudio}>
                Enable audio
              </button>
            </div>
          )}

          {c.connectionError && (
            <div className="card collab-alert warn" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <b>Connection notice</b>
                <div className="small muted">{c.connectionError}</div>
              </div>
            </div>
          )}

          <div className="card session-code" style={{ marginTop: 8 }}>
            <div className="row" style={{ justifyContent: 'center', gap: 6, marginBottom: 4 }}>
              <span className={'dot ' + (c.status === 'live' ? 'read' : 'revisit')} />
              <span className="small muted" style={{ fontWeight: 700 }}>
                {c.status === 'connecting' ? 'Connecting to study room…' : 'Live session · Tap code to copy'}
              </span>
            </div>
            <button type="button" className="code" aria-live="polite" onClick={copyCode} title="Tap to copy code">
              {c.code}
            </button>
            <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn" onClick={share}><Icon name="share" /> Invite</button>
              <button className="btn secondary" onClick={copyLink}>Copy link</button>
            </div>
            {c.waitingLong && c.participants.length === 0 && (
              <p className="small muted" style={{ marginBottom: 0, marginTop: 12 }}>
                Nobody has connected yet. Share the code and make sure everyone enters the same one. Some strict mobile or corporate networks block peer-to-peer calls; Wi-Fi usually works best.
              </p>
            )}
          </div>

          <div className="section-title">In this session · {everyone.length}/6</div>
          <div className="card list">
            {everyone.map((p) => (
              <div className="item" key={p.id}>
                <Avatar p={p} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>
                    {p.name}
                    {p.self && <span className="muted small"> (you)</span>}
                    {p.leader && <span className="badge accent" style={{ marginLeft: 6 }}>Leading</span>}
                  </div>
                  <div className="small muted">
                    {p.label}
                    {!p.mic ? ' · listening only' : p.muted ? ' · muted' : p.speaking ? ' · speaking' : ''}
                  </div>
                </div>
                {!p.self && (
                  <div className="row" style={{ gap: 4 }}>
                    {followable(p.path) && p.path !== c.me!.path && (
                      <Link className="btn ghost" style={{ minHeight: 34, fontSize: '.82rem' }} to={p.path}>
                        Go
                      </Link>
                    )}
                    {c.followingId === p.id
                      ? <button className="btn secondary" style={{ minHeight: 34, padding: '0 12px', fontSize: '.82rem' }} onClick={() => c.follow(null)}>Unfollow</button>
                      : <button className="btn ghost" style={{ minHeight: 34, fontSize: '.82rem' }} onClick={() => c.follow(p.id)}>Follow</button>}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="section-title">Controls</div>
          <div className="card">
            <button
              className="setting"
              style={{ width: '100%', textAlign: 'left' }}
              onClick={() => (c.me!.mic ? c.toggleMute() : c.enableMic())}
            >
              <div className="l">
                {!c.me.mic ? 'Enable microphone' : c.me.muted ? 'You are muted' : 'Your microphone is on'}
                <small>
                  {!c.me.mic
                    ? 'You joined in listen-only mode. Tap to turn on your mic without leaving.'
                    : 'Tap to ' + (c.me.muted ? 'unmute' : 'mute')}
                </small>
              </div>
              <span className={'switch' + (c.me.mic && !c.me.muted ? ' on' : '')} />
            </button>
            <button className="setting" style={{ width: '100%', textAlign: 'left' }} onClick={() => c.setLeading(!c.me!.leader)}>
              <div className="l">Lead the group<small>Everyone follows the verses and pages you open. They can stop following any time.</small></div>
              <span className={'switch' + (c.me.leader ? ' on' : '')} />
            </button>
            <button className="setting" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSetting('showCursors', !s.showCursors)}>
              <div className="l">Show others' cursors<small>Pointers, touches and text selections of people on the same page</small></div>
              <span className={'switch' + (s.showCursors ? ' on' : '')} />
            </button>
            <button className="setting" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSetting('shareCursor', !s.shareCursor)}>
              <div className="l">Share my pointer<small>Let others see where you point and what you select</small></div>
              <span className={'switch' + (s.shareCursor ? ' on' : '')} />
            </button>
          </div>
          <div className="row" style={{ margin: '16px 0', gap: 8 }}>
            <Link className="btn secondary" style={{ flex: 1 }} to="/read">Open the Gita</Link>
            <button className="btn danger" style={{ flex: 1, border: '1px solid var(--line)' }} onClick={() => { c.leave(); toast('You left the session'); }}>
              <Icon name="logout" /> Leave
            </button>
          </div>
          <p className="small muted" style={{ textAlign: 'center' }}>Voice goes directly between devices, encrypted, and is never recorded. Up to 6 people.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar back="/" title="Study together" />
      <div className="page">
        <div className="home-banner">
          <div className="milestone-pill" style={{ color: 'var(--accent)' }}>
            <span style={{ fontFamily: 'var(--deva)', fontSize: '1rem' }}>सत्सङ्ग</span>
            <span>Peer-to-peer Satsanga</span>
          </div>
          <h1 style={{ fontSize: '1.5rem', marginTop: 10 }}>Read the Gita with friends</h1>
          <div className="sub">
            Talk over encrypted voice, follow verses together, and see live pointers & text selections. No account needed — just share a 6-letter code.
          </div>
        </div>

        <div className="section-title">Your profile</div>
        <div className="card" style={{ padding: 16 }}>
          <input
            className="field"
            placeholder="Your name"
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && setSetting('collabName', name.trim())}
          />
          <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {palette.map((col) => (
              <button
                key={col}
                type="button"
                className={'swatch' + (s.collabColor === col ? ' on' : '')}
                style={{ background: col, borderColor: s.collabColor === col ? 'var(--text)' : 'transparent' }}
                onClick={() => setSetting('collabColor', col)}
                aria-label={`Colour ${col}`}
              />
            ))}
          </div>
        </div>

        {linkCode && (
          <button className="btn block" style={{ marginTop: 16 }} disabled={busy} onClick={() => joinIt(linkCode)}>
            <Icon name="users" /> {busy ? 'Joining…' : `Join session ${linkCode}`}
          </button>
        )}

        <div className="section-title">Start</div>
        <button className="btn block" disabled={busy} onClick={start}>
          <Icon name="plus" /> {busy ? 'Starting session…' : 'Start a new session'}
        </button>

        <div className="section-title">Or join with a code or invite link</div>
        <div className="row">
          <input
            className="field"
            style={{ textTransform: 'uppercase', letterSpacing: '.12em', fontWeight: 700 }}
            placeholder="ABC123 or paste invite link"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && joinIt()}
          />
          <button className="btn secondary" disabled={busy} onClick={() => joinIt()}>
            {busy ? '…' : 'Join'}
          </button>
        </div>
        <p className="small muted" style={{ marginTop: 16 }}>
          Your browser will ask for the microphone; if you decline, you can still listen and enable it later. Works best on Wi-Fi with up to 6 people.
        </p>
      </div>
    </>
  );
}
