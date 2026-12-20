import { useEffect, useState } from 'react';
import { api, type UserProfile } from './api/client';

const MODULE_CARDS = [
  { id: 'cbcs', icon: '📅', name: 'CBCS Course Planner', desc: 'Clash-free weekly timetable with credit targets and locks.' },
  { id: 'teams', icon: '👥', name: 'Student Arrangement', desc: 'Balanced project teams and pods with live rule checks.' },
  { id: 'exam', icon: '🪑', name: 'Exam Seating', desc: 'Alternating-branch seating across rooms with broken-desk reflow.' },
  { id: 'tch', icon: '🎓', name: 'Faculty Schedule', desc: 'Department timetable with zero teacher or room double-bookings.' }
] as const;

export function App() {
  const [health, setHealth] = useState<{ ok: boolean; db?: string } | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [query, setQuery] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('zf_theme') === 'dark');
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem('zf_onboarded'));

  useEffect(() => {
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('zf_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    api<{ ok: boolean; db: string }>('/api/health').then(setHealth).catch(() => setHealth({ ok: false }));
    try {
      const raw = sessionStorage.getItem('zf_me');
      if (raw) setUser(JSON.parse(raw) as UserProfile);
    } catch {
      setUser(null);
    }
  }, []);

  const filtered = MODULE_CARDS.filter(
    m => !query.trim() || `${m.name} ${m.desc}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas)', color: 'var(--ink)' }}>
      <header style={{ background: 'var(--navy)', color: '#fff', padding: '14px 24px', borderBottom: '2px solid var(--cyan)', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 18, letterSpacing: '-0.02em' }}>
          ZeroForm <span style={{ color: 'var(--cyan)' }}>AI</span> <span style={{ fontSize: 12, opacity: 0.7, fontWeight: 500 }}>Phase 2 SPA</span>
        </strong>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#cfe0ff' }}>
          {health ? (health.ok ? `API online (${health.db})` : 'API offline') : 'Checking API…'}
        </span>
        <button
          type="button"
          onClick={() => setDark(d => !d)}
          style={{ background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,.35)', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}
        >
          {dark ? '☀ Light' : '☾ Dark'}
        </button>
        <a href={user ? `/${user.r}.html` : '/signin.html'} style={{ color: '#fff', border: '1px solid rgba(255,255,255,.35)', padding: '6px 12px', borderRadius: 8, textDecoration: 'none', fontSize: 13.5 }}>
          {user ? `${user.n} (${user.r})` : 'Sign in'}
        </a>
      </header>
      <main style={{ maxWidth: 1060, margin: '28px auto', padding: '0 16px', display: 'grid', gap: 18 }}>
        {showIntro && (
          <section style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderLeft: '4px solid var(--cyan-d)', borderRadius: 12, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <strong>Welcome to ZeroForm AI</strong>
              <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>Scan a sheet → speak or type rules → drag or use keyboard (Tab + Enter) → validate → export (PDF/Excel/CSV/ICS).</div>
            </div>
            <button
              type="button"
              onClick={() => { localStorage.setItem('zf_onboarded', '1'); setShowIntro(false); }}
              style={{ background: 'var(--cyan-d)', color: '#fff', border: 0, borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontWeight: 600 }}
            >
              Got it
            </button>
          </section>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: 28, color: 'var(--ink)', letterSpacing: '-0.02em' }}>Workspace Hub</h1>
            <p style={{ margin: 0, color: 'var(--muted)' }}>Shared React + TypeScript shell connected to the live <code>/api/*</code> backend.</p>
          </div>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search workflows…"
            aria-label="Search workflows"
            style={{ padding: '9px 12px', borderRadius: 9, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)', minWidth: 220 }}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {filtered.map(m => (
            <a
              key={m.id}
              href={`/workspace.html?m=${m.id}`}
              style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 14, padding: 18, textDecoration: 'none', color: 'inherit', display: 'block', boxShadow: 'var(--shadow-sm)' }}
            >
              <div style={{ fontSize: 24, marginBottom: 8 }}>{m.icon}</div>
              <div style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>{m.name}</div>
              <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>{m.desc}</div>
            </a>
          ))}
        </div>
      </main>
    </div>
  );
}
