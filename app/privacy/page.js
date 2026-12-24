import { TopBar, Footer } from '../ui';

export const metadata = {
  title: 'Privacy Policy — Grief',
  description: 'Grief-এর গোপনীয়তা নীতি: প্রেরকের পরিচয় আমরা store করি না।',
};

export default function Privacy() {
  return (
    <main className="wrap">
      <TopBar />
      <div className="prose fade-up">
        <h1 className="serif" style={{ fontSize: 34, marginTop: 14 }}>Privacy Policy</h1>
        <p>গোপনীয়তা নীতি · সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬</p>

        <h2>আমাদের প্রতিশ্রুতি</h2>
        <p>
          <b>কে চিঠি পাঠিয়েছে, আমরা কখনো বিক্রি করব না, hint-ও দেব না।
          ভুয়া চিঠিও বানাব না।</b> We will never sell who sent it.
          We will never fake a letter.
        </p>

        <h2>প্রেরক সম্পর্কে আমরা যা রাখি না</h2>
        <ul>
          <li>নাম, ফোন নম্বর, email, ছবি বা কোনো account — চিঠি পাঠাতে account-ই লাগে না।</li>
          <li>IP address বা device-এর পরিচয় plain আকারে রাখা হয় না।</li>
          <li>প্রেরককে চেনার কোনো উপায় আমরা রাখি না, তাই টাকা দিলেও কেউ জানতে পারবে না।</li>
        </ul>

        <h2>যা রাখা হয়</h2>
        <ul>
          <li>
            <b>Hashed fingerprint:</b> IP + browser তথ্য থেকে বানানো একটা একমুখী
            (one-way) hash — শুধু rate-limit, block আর spam ঠেকাতে। এটা দিয়ে
            কাউকে চেনা যায় না এবং এটা কারো কাছে দেখানো হয় না।
          </li>
          <li><b>চিঠির লেখা, mood আর সময়</b> — যাতে প্রাপক পড়তে পারে।</li>
          <li>
            <b>Account তথ্য:</b> username, display name, bio, ছবি, theme;
            Google দিয়ে login করলে Google account-এর id ও email;
            PIN থাকলে শুধু salted hash (আসল PIN আমরা জানি না)।
          </li>
          <li>Push notification চালু করলে browser-এর push subscription।</li>
        </ul>

        <h2>চিঠি কে দেখতে পায়</h2>
        <p>
          চিঠি default-এ private — শুধু প্রাপক। প্রাপক নিজে publish করলেই
          চিঠি + reply public wall-এ যায়, তখনও প্রেরক অজানা থাকে।
          মন-খারাপের (self-harm) ইঙ্গিত থাকা চিঠি wall-এ publish করা যায় না।
          Report হলে admin চিঠিটা দেখতে পারে moderation-এর জন্য।
        </p>

        <h2>Notification</h2>
        <p>
          Push/email notification-এ চিঠির লেখা কখনো পাঠানো হয় না — শুধু
          "নতুন চিঠি এসেছে"। Settings থেকে যেকোনো সময় বন্ধ করা যায়।
        </p>

        <h2>তোমার অধিকার</h2>
        <ul>
          <li>Settings থেকে নিজের সব data JSON-এ export করা যায়।</li>
          <li>Account delete করলে profile, link আর সব চিঠি চিরতরে মুছে যায়।</li>
          <li>Inbox pause, private mode, blocked words, link বদল — সব তোমার হাতে।</li>
        </ul>

        <h2>বয়স</h2>
        <p>Grief 16 বছর বা তার বেশি বয়সীদের জন্য।</p>

        <h2>English summary</h2>
        <p>
          Senders need no account. We never store a sender's name, number,
          email, or plain IP — only a one-way hashed fingerprint used for
          rate-limiting and blocking, never shown to anyone. Letters are
          private unless the recipient publishes them. We will never sell
          who sent a letter, offer sender hints, or fake letters. You can
          export your data or delete your account (and all letters) anytime
          from Settings. Grief is for ages 16+.
        </p>
      </div>
      <Footer />
    </main>
  );
}
