import { TopBar, Footer } from '../ui';

export const metadata = {
  title: 'Privacy Policy — Grief',
  description: 'The Grief privacy policy: we never store who sent an anonymous letter.',
};

// Server component (no language toggle here), so both languages are
// rendered stacked: English first, Bangla below.
export default function Privacy() {
  return (
    <main className="wrap">
      <TopBar />
      <div className="prose fade-up">
        <h1 className="serif" style={{ fontSize: 34, marginTop: 14 }}>Privacy Policy</h1>
        <p>Last updated: December 2026</p>

        <h2>Our promise</h2>
        <p>
          <b>We will never sell who sent an anonymous letter, offer hints
          about the sender, or fake a letter.</b>
        </p>

        <h2>What we do not keep about letter senders</h2>
        <ul>
          <li>No name, phone number, email, photo, or account — sending a letter needs no account at all.</li>
          <li>No IP address or device identity stored in plain form.</li>
          <li>No way to identify a sender, so nobody can find out who wrote a letter — not even for money.</li>
        </ul>

        <h2>What we do keep</h2>
        <ul>
          <li>
            <b>Hashed fingerprint:</b> a one-way hash built from IP and
            browser details, used only for rate-limiting, blocking, and
            stopping spam. It cannot identify anyone and is never shown
            to anyone.
          </li>
          <li><b>The letter itself, its mood, and its time</b> — so the recipient can read it.</li>
          <li>
            <b>Account information:</b> you can sign up with your name,
            a username, and a password, or sign in with Google. We store
            your name, username, display name, bio, photo, and theme.
            Passwords are stored only as a salted hash — never in plain
            text, and we cannot read them. If you use Google sign-in, we
            also store your Google account ID and email address.
          </li>
          <li>
            <b>Social features:</b> your friends and follows, the chat
            messages you send and receive (stored so both sides can read
            the conversation history), and feed activity such as follows
            and published letters. Unlike anonymous letters, friends,
            chat, and feed activity are tied to your username.
          </li>
          <li>Your browser push subscription, if you turn on push notifications.</li>
        </ul>

        <h2>Who can see what</h2>
        <p>
          Letters are private by default — only the recipient can read
          them. A letter and its reply appear on the public wall and in
          feeds only if the recipient chooses to publish them, and the
          sender stays anonymous even then. Letters suggesting self-harm
          cannot be published. Chat messages are visible only to the
          people in the conversation. If a letter, message, or profile
          is reported, an admin may view it for moderation.
        </p>

        <h2>Notifications</h2>
        <p>
          Push and email notifications never include letter text — only
          that something new has arrived. You can turn them off at any
          time in Settings.
        </p>

        <h2>Your rights</h2>
        <ul>
          <li>Export all of your data as JSON from Settings.</li>
          <li>Deleting your account permanently removes your profile, your link, your letters, and your social data.</li>
          <li>Pause your inbox, use private mode, set blocked words, block people, or change your link — all under your control.</li>
        </ul>

        <h2>Age</h2>
        <p>Grief is for people aged 16 and over.</p>

        <hr style={{ margin: '40px 0', opacity: 0.3 }} />

        <div lang="bn">
          <h1 className="serif" style={{ fontSize: 34 }}>গোপনীয়তা নীতি</h1>
          <p>সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬</p>

          <h2>আমাদের প্রতিশ্রুতি</h2>
          <p>
            <b>কে নাম-ছাড়া চিঠি পাঠিয়েছে, আমরা কখনো বিক্রি করব না, hint-ও
            দেব না। ভুয়া চিঠিও বানাব না।</b>
          </p>

          <h2>চিঠির প্রেরক সম্পর্কে আমরা যা রাখি না</h2>
          <ul>
            <li>নাম, ফোন নম্বর, email, ছবি বা কোনো account — চিঠি পাঠাতে account-ই লাগে না।</li>
            <li>IP address বা device-এর পরিচয় plain আকারে রাখা হয় না।</li>
            <li>প্রেরককে চেনার কোনো উপায় আমরা রাখি না, তাই টাকা দিলেও কেউ জানতে পারবে না।</li>
          </ul>

          <h2>যা রাখা হয়</h2>
          <ul>
            <li>
              <b>Hashed fingerprint:</b> IP ও browser তথ্য থেকে বানানো একমুখী
              (one-way) hash — শুধু rate-limit, block আর spam ঠেকাতে। এটা
              দিয়ে কাউকে চেনা যায় না এবং কারো কাছে দেখানো হয় না।
            </li>
            <li><b>চিঠির লেখা, mood আর সময়</b> — যাতে প্রাপক পড়তে পারে।</li>
            <li>
              <b>Account তথ্য:</b> নাম, username ও password দিয়ে sign up করা
              যায়, অথবা Google দিয়ে sign in করা যায়। আমরা তোমার নাম,
              username, display name, bio, ছবি ও theme রাখি। Password শুধু
              salted hash আকারে থাকে — কখনো plain text-এ নয়, আমরা পড়তেও
              পারি না। Google দিয়ে sign in করলে Google account-এর ID ও
              email-ও রাখা হয়।
            </li>
            <li>
              <b>Social feature:</b> তোমার বন্ধু ও follow, পাঠানো-পাওয়া chat
              message (দুই পক্ষই যাতে আগের কথা পড়তে পারে, তাই store করা
              হয়) এবং feed activity (যেমন follow ও প্রকাশিত চিঠি)। নাম-ছাড়া
              চিঠির মতো নয় — বন্ধু, chat ও feed তোমার username-এর সঙ্গেই যুক্ত।
            </li>
            <li>Push notification চালু করলে browser-এর push subscription।</li>
          </ul>

          <h2>কে কী দেখতে পায়</h2>
          <p>
            চিঠি default-এ private — শুধু প্রাপক পড়তে পারে। প্রাপক নিজে
            publish করলেই চিঠি ও reply public wall ও feed-এ যায়, তখনও
            প্রেরক অজানা থাকে। আত্মহত্যার (self-harm) ইঙ্গিত থাকা চিঠি
            publish করা যায় না। Chat message শুধু সেই conversation-এর
            মানুষেরাই দেখতে পায়। চিঠি, message বা profile report হলে admin
            moderation-এর জন্য দেখতে পারে।
          </p>

          <h2>Notification</h2>
          <p>
            Push/email notification-এ চিঠির লেখা কখনো পাঠানো হয় না — শুধু
            নতুন কিছু এসেছে জানানো হয়। Settings থেকে যেকোনো সময় বন্ধ করা যায়।
          </p>

          <h2>তোমার অধিকার</h2>
          <ul>
            <li>Settings থেকে নিজের সব data JSON-এ export করা যায়।</li>
            <li>Account delete করলে profile, link, সব চিঠি ও social data চিরতরে মুছে যায়।</li>
            <li>Inbox pause, private mode, blocked words, মানুষ block করা, link বদল — সব তোমার হাতে।</li>
          </ul>

          <h2>বয়স</h2>
          <p>Grief 16 বছর বা তার বেশি বয়সীদের জন্য।</p>
        </div>
      </div>
      <Footer />
    </main>
  );
}
