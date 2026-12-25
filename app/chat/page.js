'use client';
import { Suspense, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Send, ArrowLeft } from 'lucide-react';
import { api, getToken, timeAgo } from '../../lib/client';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, Avatar } from '../ui';

function ChatInner() {
  const router = useRouter();
  const params = useSearchParams();
  const to = params.get('to');
  const { t } = useLang();
  const [convs, setConvs] = useState(null);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const token = typeof window !== 'undefined' ? getToken() : null;
  const bottomRef = useRef(null);

  const loadConvs = useCallback(async () => {
    if (!token) return;
    try { setConvs((await api('conversations', { token })).conversations); }
    catch (e) { setError(e.message); }
  }, [token]);

  const loadThread = useCallback(async () => {
    if (!token || !to) return;
    try { setThread(await api('chatThread', { token, username: to })); }
    catch (e) { setError(e.message); }
  }, [token, to]);

  useEffect(() => { loadConvs(); }, [loadConvs]);
  useEffect(() => { loadThread(); }, [loadThread]);
  useEffect(() => {
    if (!to) return;
    const id = setInterval(loadThread, 5000);
    return () => clearInterval(id);
  }, [to, loadThread]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [thread]);

  async function send() {
    if (!text.trim()) return;
    try {
      await api('sendMessage', { token, username: to, body: text.trim() });
      setText(''); await loadThread();
    } catch (e) { setError(e.message); }
  }

  return (
    <main className="wrap">
      <TopBar />
      <h1 className="serif" style={{ fontSize: 36, marginTop: 14 }}>{t('Chat', 'চ্যাট')}</h1>
      {error && <p className="note" style={{ color: 'var(--rose)', marginTop: 10 }}>{error}</p>}
      {!token ? (
        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <p>{t('Sign in to chat with friends.', 'বন্ধুদের সাথে চ্যাট করতে সাইন ইন করুন।')}</p>
          <button className="gold-btn" style={{ marginTop: 14 }} onClick={() => router.push('/inbox')}>
            {t('Sign in', 'সাইন ইন')}
          </button>
        </div>
      ) : to ? (
        <>
          <button className="ghost-btn" style={{ marginTop: 12 }} onClick={() => router.push('/chat')}>
            <ArrowLeft size={15} /> {t('All chats', 'সব চ্যাট')}
          </button>
          {thread && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 14 }}>
              <Avatar profile={thread.user} size={44} />
              <div><b>{thread.user.displayName}</b><div className="note">@{thread.user.username}</div></div>
            </div>
          )}
          <div className="card" style={{ marginTop: 14, minHeight: 320, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!thread ? <div className="spinner" />
              : thread.messages.length === 0
                ? <p className="note" style={{ textAlign: 'center' }}>{t('Say hello 👋', 'হ্যালো বলুন 👋')}</p>
                : thread.messages.map((m) => (
                  <div key={m.id} style={{
                    alignSelf: m.fromMe ? 'flex-end' : 'flex-start', maxWidth: '78%',
                    background: m.fromMe ? 'var(--gold)' : 'rgba(255,255,255,.07)',
                    color: m.fromMe ? '#17130c' : 'inherit',
                    padding: '9px 13px', borderRadius: 16,
                    borderBottomRightRadius: m.fromMe ? 4 : 16,
                    borderBottomLeftRadius: m.fromMe ? 16 : 4,
                  }}>
                    <div>{m.body}</div>
                    <div style={{ fontSize: 11, opacity: .65, marginTop: 3 }}>{timeAgo(m.createdAt)}</div>
                  </div>
                ))}
            <div ref={bottomRef} />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input value={text} onChange={(e) => setText(e.target.value)}
              placeholder={t('Write a message…', 'মেসেজ লিখুন…')}
              onKeyDown={(e) => e.key === 'Enter' && send()} />
            <button className="gold-btn" onClick={send}><Send size={15} /> {t('Send', 'পাঠান')}</button>
          </div>
        </>
      ) : convs === null ? <div className="spinner" />
        : convs.length === 0 ? (
          <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
            <p>{t('No conversations yet. Add a friend first.', 'এখনো কোনো চ্যাট নেই। আগে বন্ধু করুন।')}</p>
            <button className="gold-btn" style={{ marginTop: 14 }} onClick={() => router.push('/friends')}>
              {t('Find friends', 'বন্ধু খুঁজুন')}
            </button>
          </div>
        ) : convs.map((c) => (
          <button key={c.user.username} className="card"
            style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, width: '100%', textAlign: 'left', cursor: 'pointer' }}
            onClick={() => router.push('/chat?to=' + c.user.username)}>
            <Avatar profile={c.user} size={48} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{c.user.displayName}</b> <span className="note">@{c.user.username}</span>
              <div className="note" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {c.lastMessage ? c.lastMessage.body : t('Start chatting', 'চ্যাট শুরু করুন')}
              </div>
            </div>
            {c.unread > 0 && <span className="badge">{c.unread}</span>}
          </button>
        ))}
      <Footer />
    </main>
  );
}

export default function ChatPage() {
  return <Suspense fallback={<main className="wrap"><div className="spinner" /></main>}><ChatInner /></Suspense>;
}
