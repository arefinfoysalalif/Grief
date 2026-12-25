// Email notification on a new letter, via Resend's HTTP API.
// Only active when RESEND_API_KEY is set; otherwise silently skipped.
// The letter body is NEVER included in the email — just "a letter arrived".
export async function sendNewLetterEmail(user, origin) {
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key || !user || !user.email) return false;
    if (user.prefs && user.prefs.email === false) return false;
    const from = process.env.RESEND_FROM || 'Grief <onboarding@resend.dev>';
    const link = (process.env.NEXT_PUBLIC_SITE_URL || origin || '') + '/inbox';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [user.email],
        subject: 'An anonymous letter has arrived for you 💌',
        text:
          'A new anonymous letter has arrived in your Grief inbox.\n' +
          "We don't know who sent it — and we don't want to.\n\n" +
          'Open your letter: ' + link + '\n\n— Grief, say it without your name',
      }),
    });
    return res.ok;
  } catch {
    return false; // email must never break letter delivery
  }
}
