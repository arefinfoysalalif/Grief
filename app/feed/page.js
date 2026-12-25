'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, UserPlus } from 'lucide-react';
import { api, getToken, timeAgo } from '../../lib/client';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, Avatar } from '../ui';

export default function FeedPage() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [items, setItems] = useState(null);
  const [daily, setDaily] = useState(null);
  const [error, setError] = useState('');
  const token = typeof window !== 'undefined' ? getToken() : null;

  useEffect(() => {
    if (!token) return;
    api('feed', { token })
      .then((d) => { setItems(d.items); setDaily(d.dailyPrompt); })
      .catch((e) => setError(e.message));
  }, [token]);

  const dailyText = daily ? (typeof daily === 'string' ? daily : daily[lang] || daily.en) : '';

  return (
    <main className="wrap">
      <TopBar />
      <h1 className="serif" style={{ fontSize: 36, marginTop: 14 }}>{t('Feed', 'ফিড')}</h1>
      <p className="note" style={{ marginTop: 8 }}>
        {t('Letters friends chose to share, and new people joining Grief.',
           'বন্ধুদের শেয়ার করা চিঠি, আর Grief-এ নতুন আসা মানুষ।')}
      </p>
      {dailyText && (
        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> {t("Today's question", 'আজকের প্রশ্ন')}</div>
          <p className="serif" style={{ fontSize: 20, marginTop: 10 }}>{dailyText}</p>
        </div>
      )}
      {error && <p className="note" style={{ color: 'var(--rose)', marginTop: 10 }}>{error}</p>}
      {!token ? (
        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <p>{t('Sign in to see your feed.', 'ফিড দেখতে সাইন ইন করুন।')}</p>
          <button className="gold-btn" style={{ marginTop: 14 }} onClick={() => router.push('/inbox')}>
            {t('Sign in', 'সাইন ইন')}
          </button>
        </div>
      ) : items === null ? <div className="spinner" />
        : items.length === 0 ? (
          <p className="note" style={{ marginTop: 18 }}>{t('Nothing here yet.', 'এখানে এখনো কিছু নেই।')}</p>
        ) : items.map((item) => item.type === 'joined' ? (
          <div key={item.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 12 }}>
            <Avatar profile={item.user} size={44} />
            <div style={{ flex: 1 }}>
              <b>{item.user.displayName}</b> <span className="note">@{item.user.username}</span>
              <div className="note">{t('joined Grief', 'Grief-এ যোগ দিয়েছেন')} · {timeAgo(item.createdAt)}</div>
            </div>
            <button className="ghost-btn" style={{ padding: '8px 12px' }}
              onClick={() => router.push('/' + item.user.username)}>
              <UserPlus size={14} /> {t('View', 'দেখুন')}
            </button>
          </div>
        ) : (
          <article key={item.id} className="card" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Avatar profile={item.letter.owner || {}} size={40} />
              <div style={{ flex: 1 }}>
                <b>{item.letter.owner?.displayName}</b>{' '}
                <span className="note">@{item.letter.owner?.username} · {timeAgo(item.createdAt)}</span>
              </div>
              <span className="badge">{item.letter.mood}</span>
              {item.fromFriend && <span className="badge">{t('Friend', 'বন্ধু')}</span>}
            </div>
            <p style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>{item.letter.body}</p>
            {item.letter.reply && <div className="reply-box" style={{ marginTop: 10 }}>{item.letter.reply}</div>}
          </article>
        ))}
      <Footer />
    </main>
  );
}
