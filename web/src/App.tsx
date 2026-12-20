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

  useEffect(() => {
    api<{ ok: boolean; db: string }>('/api/health').then(setHealth).catch(() => setHealth({ ok: false }));
    try {
      const raw = sessionStorage.getItem('zf_me');
      if (raw) setUser(JSON.parse(raw) as UserProfile);
    } catch {
      setUser(null);
    }
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas)', color: 'var(--ink)' }}>
      <header style={{ background: 'var(--navy)', color: '#fff', padding: '14px 24px', borderBottom: '2px solid var(--cyan)', display: 'flex', alignItems: 'center', gap: 16 }}>
        <strong style={{ fontSize: 18, letterSpacing: '-0.02em' }}>
          ZeroForm <span style={{ color: 'var(--cyan)' }}>AI</span> <span style={{ fontSize: 12, opacity: 0.7, fontWeight: 500 }}>Phase 2 SPA</span>
        </strong>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#cfe0ff' }}>
          {health ? (health.ok ? `API online (${health.db})` : 'API offline') : 'Checking API…'}
        </span>
        <a href={user ? `/${user.r}.html` : '/signin.html'} style={{ color: '#fff', border: '1px solid rgba(255,255,255,.35)', padding: '6px 12px', borderRadius: 8, textDecoration: 'none', fontSize: 13.5 }}>
          {user ? `${user.n} (${user.r})` : 'Sign in'}
        </a>
      </header>
      <main style={{ maxWidth: 1060, margin: '28px auto', padding: '0 16px' }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 28, color: 'var(--navy)', letterSpacing: '-0.02em' }}>React + TypeScript Workspace Shell</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--muted)' }}>
          Strangler-migration entry point sharing the same design tokens and <code>/api/*</code> contracts as the legacy portals.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {MODULE_CARDS.map(m => (
            <a
              key={m.id}
              href={`/workspace.html?m=${m.id}`}
              style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 14, padding: 18, textDecoration: 'none', color: 'inherit', display: 'block', boxShadow: 'var(--shadow-sm)' }}
            >
              <div style={{ fontSize: 24, marginBottom: 8 }}>{m.icon}</div>
              <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>{m.name}</div>
              <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>{m.desc}</div>
            </a>
          ))}
        </div>
      </main>
    </div>
  );
}
