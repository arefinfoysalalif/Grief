'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flag, Sparkles, Flame } from 'lucide-react';
import { api, timeAgo, CATEGORIES } from '../../lib/client';
import { REACTIONS } from '../../lib/themes';
import { TopBar, Footer, Avatar, AdsSlot } from '../ui';

export default function Wall() {
  const router = useRouter();
  const [letters, setLetters] = useState(null);
  const [trending, setTrending] = useState([]);
  const [daily, setDaily] = useState('');
  const [mood, setMood] = useState('');
  const [mine, setMine] = useState({});
  const [reported, setReported] = useState({});

  const load = useCallback((m) => {
    api('wall', { mood: m || undefined })
      .then((d) => {
        setLetters(d.letters);
        setTrending(d.trending);
        setDaily(d.dailyPrompt);
      })
      .catch(() => setLetters([]));
  }, []);

  useEffect(() => { load(''); }, [load]);

  function pickMood(m) {
    const next = mood === m ? '' : m;
    setMood(next);
    load(next);
  }

  async function react(letter, reactionId) {
    try {
      const d = await api('reactWall', { id: letter.id, reaction: reactionId });
      setLetters((list) => list.map((l) =>
        l.id === letter.id ? { ...l, reactions: d.reactions } : l));
      setMine((m) => ({ ...m, [letter.id]: d.mine }));
    } catch {}
  }

  async function report(letter) {
    if (!confirm('এই চিঠিটা report করবে?')) return;
    try {
      await api('reportWallLetter', { id: letter.id });
      setReported((r) => ({ ...r, [letter.id]: true }));
    } catch {}
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/')}>নিজের link বানাও</button>
      )} />

      <div className="fade-up">
        <h1 className="serif" style={{ fontSize: 36, marginTop: 14 }}>আজকের চিঠি</h1>
        <p className="note" style={{ marginTop: 8 }}>
          যারা নিজে থেকে প্রকাশ করেছে, তাদের চিঠি আর reply। প্রেরক সবসময় অজানা।
          এখানে শুধু পাশে থাকার reaction — dislike নেই, rating নেই।
        </p>

        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> আজকের প্রশ্ন</div>
          <p className="serif" style={{ fontSize: 20, marginTop: 10 }}>{daily}</p>
        </div>

        {trending.length > 0 && (
          <p className="note" style={{ marginTop: 16 }}>
            <Flame size={14} style={{ verticalAlign: -2 }} /> Trending mood:{' '}
            {trending.slice(0, 5).map((t) => `${t.mood} (${t.count})`).join(' · ')}
          </p>
        )}

        <div className="chips" style={{ marginTop: 14 }}>
          <button className={'chip' + (!mood ? ' on' : '')} onClick={() => pickMood('')}>
            সব
          </button>
          {CATEGORIES.map((m) => (
            <button key={m} className={'chip' + (mood === m ? ' on' : '')}
              onClick={() => pickMood(m)}>
              {m}
            </button>
          ))}
        </div>

        <AdsSlot />

        <div style={{ marginTop: 20 }}>
          {letters === null ? <div className="spinner" />
            : letters.length === 0 ? (
              <div className="card" style={{ textAlign: 'center' }}>
                <div className="envelope" style={{ margin: '6px auto 18px' }}>
                  <div className="flap" /><div className="seal">G</div>
                  <div className="to">the wall is <b>quiet today</b></div>
                </div>
                <p className="note">এখনো কেউ চিঠি প্রকাশ করেনি। তোমার inbox থেকে publish করলেই এখানে আসবে।</p>
                <button className="gold-btn" style={{ marginTop: 18 }}
                  onClick={() => router.push('/inbox')}>
                  আমার চিঠি দেখো
                </button>
              </div>
            ) : letters.map((l) => (
              <article key={l.id} className="card wall-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 'none' }}>
                    <Avatar profile={l.owner || {}} size={44} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{l.owner ? l.owner.displayName : 'Grief'}</b>
                    {l.owner && (
                      <span className="note" style={{ fontSize: 13 }}>
                        {' '}· <a href={'/' + l.owner.username}>@{l.owner.username}</a>-কে লেখা
                      </span>
                    )}
                    <div className="note" style={{ fontSize: 12.5 }}>
                      {timeAgo(l.publishedAt)} · প্রেরক অজানা
                    </div>
                  </div>
                  <span className="badge">{l.mood}</span>
                </div>
                <p style={{ marginTop: 14, lineHeight: 1.85, fontSize: 16.5 }}>{l.body}</p>
                {l.reply && (
                  <div className="reply-box">
                    <b>{l.owner ? l.owner.displayName : 'Reply'}:</b> {l.reply}
                  </div>
                )}
                <div className="actions" style={{ alignItems: 'center' }}>
                  {REACTIONS.map((r) => (
                    <button key={r.id}
                      className={'chip' + (mine[l.id] === r.id ? ' on' : '')}
                      onClick={() => react(l, r.id)}>
                      {r.label} · {(l.reactions || {})[r.id] || 0}
                    </button>
                  ))}
                  <button className="ghost-btn" style={{ marginLeft: 'auto', padding: '6px 12px' }}
                    disabled={reported[l.id]} onClick={() => report(l)}>
                    <Flag size={13} style={{ verticalAlign: -2 }} />{' '}
                    {reported[l.id] ? 'Reported' : 'Report'}
                  </button>
                </div>
              </article>
            ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
