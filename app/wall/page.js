'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flag, Sparkles, Flame } from 'lucide-react';
import { api, timeAgo, CATEGORIES } from '../../lib/client';
import { REACTIONS, MOOD_LABELS } from '../../lib/themes';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, Avatar, AdsSlot } from '../ui';

export default function Wall() {
  const router = useRouter();
  const { t } = useLang();
  const moodLabel = (m) => (MOOD_LABELS[m] ? t(MOOD_LABELS[m].en, MOOD_LABELS[m].bn) : m);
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
    if (!confirm(t('Report this letter?', 'এই চিঠিটা report করবে?'))) return;
    try {
      await api('reportWallLetter', { id: letter.id });
      setReported((r) => ({ ...r, [letter.id]: true }));
    } catch {}
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/')}>{t('Create your own link', 'নিজের link বানাও')}</button>
      )} />

      <div className="fade-up">
        <h1 className="serif" style={{ fontSize: 36, marginTop: 14 }}>{t('Today’s letters', 'আজকের চিঠি')}</h1>
        <p className="note" style={{ marginTop: 8 }}>
          {t('Letters and replies that people chose to share. The sender always stays unknown.',
            'যারা নিজে থেকে প্রকাশ করেছে, তাদের চিঠি আর reply। প্রেরক সবসময় অজানা।')}{' '}
          {t('Only supportive reactions here — no dislikes, no ratings.',
            'এখানে শুধু পাশে থাকার reaction — dislike নেই, rating নেই।')}
        </p>

        <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
          <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> {t('Today’s question', 'আজকের প্রশ্ন')}</div>
          <p className="serif" style={{ fontSize: 20, marginTop: 10 }}>{daily && typeof daily === 'object' ? t(daily.en, daily.bn) : daily}</p>
        </div>

        {trending.length > 0 && (
          <p className="note" style={{ marginTop: 16 }}>
            <Flame size={14} style={{ verticalAlign: -2 }} /> {t('Trending moods:', 'Trending mood:')}{' '}
            {trending.slice(0, 5).map((x) => `${moodLabel(x.mood)} (${x.count})`).join(' · ')}
          </p>
        )}

        <div className="chips" style={{ marginTop: 14 }}>
          <button className={'chip' + (!mood ? ' on' : '')} onClick={() => pickMood('')}>
            {t('All', 'সব')}
          </button>
          {CATEGORIES.map((m) => (
            <button key={m} className={'chip' + (mood === m ? ' on' : '')}
              onClick={() => pickMood(m)}>
              {moodLabel(m)}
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
                  <div className="to">{t('the wall is', 'আজ wall-টা')} <b>{t('quiet today', 'চুপচাপ')}</b></div>
                </div>
                <p className="note">{t('No one has shared a letter yet. Publish one from your inbox and it will appear here.', 'এখনো কেউ চিঠি প্রকাশ করেনি। তোমার inbox থেকে publish করলেই এখানে আসবে।')}</p>
                <button className="gold-btn" style={{ marginTop: 18 }}
                  onClick={() => router.push('/inbox')}>
                  {t('See my letters', 'আমার চিঠি দেখো')}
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
                        {t(' · written to ', ' · ')}<a href={'/' + l.owner.username}>@{l.owner.username}</a>{t('', '-কে লেখা')}
                      </span>
                    )}
                    <div className="note" style={{ fontSize: 12.5 }}>
                      {timeAgo(l.publishedAt)} · {t('Sender unknown', 'প্রেরক অজানা')}
                    </div>
                  </div>
                  <span className="badge">{moodLabel(l.mood)}</span>
                </div>
                <p style={{ marginTop: 14, lineHeight: 1.85, fontSize: 16.5 }}>{l.body}</p>
                {l.reply && (
                  <div className="reply-box">
                    <b>{l.owner ? l.owner.displayName : t('Reply', 'Reply')}:</b> {l.reply}
                  </div>
                )}
                <div className="actions" style={{ alignItems: 'center' }}>
                  {REACTIONS.map((r) => (
                    <button key={r.id}
                      className={'chip' + (mine[l.id] === r.id ? ' on' : '')}
                      onClick={() => react(l, r.id)}>
                      {t(r.label, r.labelBn)} · {(l.reactions || {})[r.id] || 0}
                    </button>
                  ))}
                  <button className="ghost-btn" style={{ marginLeft: 'auto', padding: '6px 12px' }}
                    disabled={reported[l.id]} onClick={() => report(l)}>
                    <Flag size={13} style={{ verticalAlign: -2 }} />{' '}
                    {reported[l.id] ? t('Reported', 'Report করা হয়েছে') : 'Report'}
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
