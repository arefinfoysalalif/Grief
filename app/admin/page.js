'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, timeAgo } from '../../lib/client';
import { TopBar, Footer } from '../ui';

// Hidden admin panel. Login code comes from the ADMIN_CODE env var
// (demo mode default: "demo-admin" — see README; never hardcode a real one).
export default function Admin() {
  const [adminToken, setAdminToken] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('reports');
  const [users, setUsers] = useState([]);
  const [letters, setLetters] = useState([]);
  const [reports, setReports] = useState([]);
  const [q, setQ] = useState('');

  const loadAll = useCallback(async (tok, query = '') => {
    const [st, us, ls, rs] = await Promise.all([
      api('adminStats', { adminToken: tok }),
      api('adminUsers', { adminToken: tok, q: query }),
      api('adminLetters', { adminToken: tok, q: query }),
      api('adminReports', { adminToken: tok }),
    ]);
    setStats(st.stats);
    setUsers(us.users);
    setLetters(ls.letters);
    setReports(rs.reports);
  }, []);

  useEffect(() => {
    const tok = sessionStorage.getItem('grief-admin-token');
    if (tok) {
      setAdminToken(tok);
      loadAll(tok).catch(() => {
        sessionStorage.removeItem('grief-admin-token');
        setAdminToken(null);
      });
    }
  }, [loadAll]);

  async function login(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('adminLogin', { code });
      sessionStorage.setItem('grief-admin-token', d.adminToken);
      setAdminToken(d.adminToken);
      await loadAll(d.adminToken);
    } catch (ex) { setError(ex.message); }
  }

  async function act(action, payload) {
    setError('');
    try {
      await api(action, { adminToken, ...payload });
      await loadAll(adminToken, q);
    } catch (ex) { setError(ex.message); }
  }

  if (!adminToken) {
    return (
      <main className="wrap">
        <TopBar />
        <form className="card fade-up" onSubmit={login} style={{ marginTop: 40 }}>
          <div className="serif" style={{ fontSize: 26 }}>Admin</div>
          <label>Admin code</label>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)}
            placeholder="••••••••" required autoComplete="current-password" />
          {error && <div className="err">{error}</div>}
          <button className="gold-btn" style={{ marginTop: 20 }}>ঢুকো</button>
        </form>
        <Footer />
      </main>
    );
  }

  return (
    <main className="wrap wide">
      <TopBar right={(
        <button className="ghost-btn" onClick={async () => {
          try { await api('adminLogout', { adminToken }); } catch {}
          sessionStorage.removeItem('grief-admin-token');
          setAdminToken(null);
        }}>
          Admin logout
        </button>
      )} />
      <h1 className="serif" style={{ fontSize: 32, marginTop: 12 }}>Admin panel</h1>
      {error && <div className="err">{error}</div>}

      {stats && (
        <div className="stats" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat"><div className="v">{stats.users}</div><div className="k">Users (+{stats.todayUsers} আজ)</div></div>
          <div className="stat"><div className="v">{stats.letters}</div><div className="k">Letters (+{stats.todayLetters} আজ)</div></div>
          <div className="stat"><div className="v">{stats.openReports}</div><div className="k">Open reports</div></div>
          <div className="stat"><div className="v">{stats.published}</div><div className="k">Wall-এ প্রকাশিত</div></div>
          <div className="stat"><div className="v">{stats.bannedUsers}</div><div className="k">Banned users</div></div>
          <div className="stat"><div className="v">{stats.bannedFps}</div><div className="k">Banned senders</div></div>
          <div className="stat"><div className="v">{stats.pushSubs}</div><div className="k">Push subs</div></div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Search user / letter…" />
        <button className="ghost-btn" style={{ flex: 'none' }}
          onClick={() => loadAll(adminToken, q)}>
          খুঁজো
        </button>
      </div>

      <div className="chips">
        {[['reports', `Reports (${reports.filter((r) => r.status === 'open').length} open)`],
          ['users', 'Users'], ['letters', 'Letters']].map(([id, label]) => (
          <button key={id} className={'chip' + (tab === id ? ' on' : '')}
            onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        {tab === 'reports' && (
          reports.length === 0 ? <p className="note">কোনো report নেই।</p>
            : reports.map((r) => (
              <div key={r.id} className="card wall-card">
                <span className="badge">{r.type}</span>{' '}
                <span className={'badge' + (r.status === 'open' ? ' warn' : '')}>{r.status}</span>{' '}
                <span className="note" style={{ fontSize: 13 }}>
                  @{r.username} · {timeAgo(r.createdAt)}{r.reason ? ' · ' + r.reason : ''}
                </span>
                {r.letter && (
                  <p style={{ marginTop: 10, lineHeight: 1.75 }}>
                    <span className="badge">{r.letter.mood}</span> {r.letter.body}
                  </p>
                )}
                {r.status === 'open' && (
                  <div className="actions">
                    <button className="ghost-btn"
                      onClick={() => act('adminReportAction', { id: r.id, act: 'resolve' })}>
                      Resolve
                    </button>
                    {r.letter && (
                      <>
                        <button className="ghost-btn"
                          onClick={() => act('adminReportAction', { id: r.id, act: 'unpublish' })}>
                          Wall থেকে নামাও
                        </button>
                        <button className="ghost-btn danger"
                          onClick={() => act('adminReportAction', { id: r.id, act: 'deleteLetter' })}>
                          চিঠি মুছো
                        </button>
                        <button className="ghost-btn danger"
                          onClick={() => act('adminReportAction', { id: r.id, act: 'banSenderFp' })}>
                          প্রেরক ban করো
                        </button>
                      </>
                    )}
                    <button className="ghost-btn danger"
                      onClick={() => act('adminReportAction', { id: r.id, act: 'banRecipient' })}>
                      Profile ban করো
                    </button>
                  </div>
                )}
              </div>
            ))
        )}

        {tab === 'users' && (
          <div className="table-scroll">
            <table className="admin">
              <thead>
                <tr><th>User</th><th>চিঠি</th><th>যোগ দিয়েছে</th><th>অবস্থা</th><th /></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.displayName}</b>
                      <div className="note" style={{ fontSize: 12.5 }}>
                        {u.username ? '@' + u.username : '(username নেই)'}
                        {u.email ? ' · ' + u.email : ''}
                      </div>
                    </td>
                    <td>{u.letters}</td>
                    <td>{timeAgo(u.createdAt)}</td>
                    <td>{u.banned ? <span className="badge warn">banned</span>
                      : u.premium ? <span className="badge premium">premium</span> : 'active'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="ghost-btn" style={{ padding: '6px 12px', marginRight: 6 }}
                        onClick={() => act('adminBanUser', { id: u.id, banned: !u.banned })}>
                        {u.banned ? 'Unban' : 'Ban'}
                      </button>
                      <button className="ghost-btn danger" style={{ padding: '6px 12px' }}
                        onClick={() => {
                          if (confirm(u.displayName + '-এর account ও সব চিঠি মুছে যাবে। নিশ্চিত?'))
                            act('adminDeleteUser', { id: u.id });
                        }}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'letters' && (
          letters.length === 0 ? <p className="note">কোনো চিঠি নেই।</p>
            : letters.map((l) => (
              <div key={l.id} className="card wall-card">
                <span className="badge">{l.mood}</span>{' '}
                <span className="note" style={{ fontSize: 13 }}>
                  → @{l.to} · {timeAgo(l.createdAt)}
                  {l.published ? ' · প্রকাশিত' : ''}
                  {l.flagged ? ` · ⚠ toxicity ${l.toxicity}` : ''}
                  {l.selfHarm ? ' · self-harm signal' : ''}
                  {l.reported ? ' · reported' : ''}
                </span>
                <p style={{ marginTop: 10, lineHeight: 1.75 }}>{l.body}</p>
                <div className="actions">
                  <button className="ghost-btn danger"
                    onClick={() => {
                      if (confirm('চিঠিটা মুছে ফেলবে?')) act('adminDeleteLetter', { id: l.id });
                    }}>
                    চিঠি মুছো
                  </button>
                </div>
              </div>
            ))
        )}
      </div>

      <Footer />
    </main>
  );
}
