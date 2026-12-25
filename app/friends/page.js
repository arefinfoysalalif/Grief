'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, UserPlus, Check, X, MessageCircle } from 'lucide-react';
import { api, getToken } from '../../lib/client';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, Avatar } from '../ui';

export default function FriendsPage() {
  const router = useRouter();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [discover, setDiscover] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const token = typeof window !== 'undefined' ? getToken() : null;

  const load = useCallback(async (query = '') => {
    if (!token) return;
    try {
      const [f, d] = await Promise.all([
        api('friends', { token }),
        api('discover', { token, q: query }),
      ]);
      setData(f); setDiscover(d.users);
    } catch (e) { setError(e.message); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function act(fn) { try { await fn(); await load(q); } catch (e) { setError(e.message); } }

  const row = (u, actions) => (
    <div key={u.username} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10 }}>
      <Avatar profile={u} size={48} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>{u.displayName}</b>
        <div className="note">@{u.username}{u.bio ? ' · ' + u.bio : ''}</div>
      </div>
      {actions}
    </div>
  );

  return (
    <main className="wrap">
      <TopBar />
      <h1 className="serif" style={{ fontSize: 36, marginTop: 14 }}>{t('Friends', 'বন্ধুরা')}</h1>
      <p className="note" style={{ marginTop: 8 }}>
        {t('Find people, send friend requests, and chat — while letters stay anonymous.',
           'মানুষ খুঁজুন, বন্ধু হতে অনুরোধ পাঠান, চ্যাট করুন — চিঠি থাকবে নাম ছাড়াই।')}
      </p>
      {error && <p className="note" style={{ color: 'var(--rose)', marginTop: 10 }}>{error}</p>}
      {!token ? (
        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <p>{t('Sign in to see your friends.', 'বন্ধুদের দেখতে সাইন ইন করুন।')}</p>
          <button className="gold-btn" style={{ marginTop: 14 }} onClick={() => router.push('/inbox')}>
            {t('Sign in', 'সাইন ইন')}
          </button>
        </div>
      ) : !data ? <div className="spinner" /> : (
        <>
          {data.incoming.length > 0 && (
            <>
              <h2 className="serif section-title">{t('Friend requests', 'বন্ধু হওয়ার অনুরোধ')}</h2>
              {data.incoming.map((f) => row(f.user, (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="gold-btn" style={{ padding: '8px 14px' }}
                    onClick={() => act(() => api('respondFriendRequest', { token, id: f.id, accept: true }))}>
                    <Check size={15} /> {t('Accept', 'গ্রহণ')}
                  </button>
                  <button className="ghost-btn" style={{ padding: '8px 12px' }}
                    onClick={() => act(() => api('respondFriendRequest', { token, id: f.id, accept: false }))}>
                    <X size={15} />
                  </button>
                </div>
              )))}
            </>
          )}
          <h2 className="serif section-title">{t('Your friends', 'আপনার বন্ধুরা')} ({data.friends.length})</h2>
          {data.friends.length === 0
            ? <p className="note">{t('No friends yet — discover people below.', 'এখনো কোনো বন্ধু নেই — নিচে মানুষ খুঁজুন।')}</p>
            : data.friends.map((f) => row(f.user, (
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="gold-btn" style={{ padding: '8px 14px' }}
                  onClick={() => router.push('/chat?to=' + f.user.username)}>
                  <MessageCircle size={15} /> {t('Chat', 'চ্যাট')}
                </button>
                <button className="ghost-btn" style={{ padding: '8px 12px' }}
                  onClick={() => act(() => api('removeFriend', { token, username: f.user.username }))}>
                  {t('Remove', 'বাদ দিন')}
                </button>
              </div>
            )))}
          <h2 className="serif section-title">{t('Discover people', 'মানুষ খুঁজুন')}</h2>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t('Search name or username…', 'নাম বা ইউজারনেম খুঁজুন…')}
              onKeyDown={(e) => e.key === 'Enter' && load(q)} />
            <button className="gold-btn" onClick={() => load(q)}><Search size={15} /></button>
          </div>
          {discover.map((u) => row(u, u.friendStatus === 'accepted' ? (
            <button className="ghost-btn" style={{ padding: '8px 14px' }}
              onClick={() => router.push('/chat?to=' + u.username)}>{t('Chat', 'চ্যাট')}</button>
          ) : u.friendStatus === 'pending' ? (
            <span className="badge">{u.friendFromMe ? t('Requested', 'অনুরোধ পাঠানো হয়েছে') : t('Wants to be friends', 'বন্ধু হতে চায়')}</span>
          ) : (
            <button className="gold-btn" style={{ padding: '8px 14px' }}
              onClick={() => act(() => api('sendFriendRequest', { token, username: u.username }))}>
              <UserPlus size={15} /> {t('Add friend', 'বন্ধু করুন')}
            </button>
          )))}
        </>
      )}
      <Footer />
    </main>
  );
}
