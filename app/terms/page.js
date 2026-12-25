import { TopBar, Footer } from '../ui';

export const metadata = {
  title: 'Terms — Grief',
  description: 'The terms of use for Grief.',
};

// Server component (no language toggle here), so both languages are
// rendered stacked: English first, Bangla below.
export default function Terms() {
  return (
    <main className="wrap">
      <TopBar />
      <div className="prose fade-up">
        <h1 className="serif" style={{ fontSize: 34, marginTop: 14 }}>Terms of Use</h1>
        <p>Last updated: December 2026</p>

        <h2>What Grief is</h2>
        <p>
          Grief is a place to send and receive anonymous letters, connect
          with friends, chat, and follow a feed of published letters. You
          can say what is on your mind here — but you may not harass
          anyone. You must be 16 or older to use Grief. You can sign up
          with your name, a username, and a password (stored only as a
          salted hash, never in plain text), or sign in with Google.
        </p>

        <h2>What is not allowed</h2>
        <ul>
          <li>Abusive, threatening, harassing, hateful, or sexually harassing letters or chat messages.</li>
          <li>Contact or payment details in anonymous letters — phone or payment numbers, email addresses, links, or social media handles.</li>
          <li>Impersonating someone else, spam, scams, or fraud — in letters, chat, or the feed.</li>
          <li>Sharing anyone's personal information (doxxing).</li>
          <li>Trying to bypass filters or rate limits, or sending letters or messages with bots.</li>
        </ul>
        <p>
          Breaking these rules may get content blocked or removed, a
          sender blocked or banned, or an account closed.
        </p>

        <h2>Your responsibilities</h2>
        <ul>
          <li>Keep your password and your Google account secure — anyone with them can sign in as you.</li>
          <li>Letters and replies you publish to the wall or feed are public — think before you publish. Chat and friends are tied to your username, unlike anonymous letters.</li>
          <li>
            Report or block harmful letters, messages, or people. If you
            are struggling or having thoughts of self-harm, please reach
            out for support: find a helpline in your country at{' '}
            <a href="https://findahelpline.org" target="_blank" rel="noreferrer">findahelpline.org</a>,
            call your local emergency number if you are in immediate
            danger, or, in Bangladesh, call Kaan Pete Roi on
            09612-119911 (3pm–3am).
          </li>
        </ul>

        <h2>Our promise</h2>
        <p>
          We will never sell who sent an anonymous letter, offer sender
          hints, or fake letters. Safety features (reporting, blocking,
          filtering) are free for everyone and will never be paid. Any
          premium features are purely cosmetic, such as themes and badges.
        </p>

        <h2>The service</h2>
        <p>
          Grief is provided "as is". We may remove content or close
          accounts for moderation, safety, or legal reasons. Changes to
          these terms will be announced on this page.
        </p>

        <hr style={{ margin: '40px 0', opacity: 0.3 }} />

        <div lang="bn">
          <h1 className="serif" style={{ fontSize: 34 }}>ব্যবহারের শর্তাবলি</h1>
          <p>সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬</p>

          <h2>Grief কী</h2>
          <p>
            Grief নাম-ছাড়া চিঠি পাঠানো ও পাওয়ার, বন্ধুদের সঙ্গে যুক্ত হওয়ার,
            chat করার এবং প্রকাশিত চিঠির feed দেখার জায়গা। এখানে মনের কথা
            বলা যায়, কিন্তু হয়রানি করা যায় না। বয়স হতে হবে 16+। নাম,
            username ও password দিয়ে sign up করা যায় (password শুধু salted
            hash আকারে থাকে, কখনো plain text-এ নয়), অথবা Google দিয়ে
            sign in করা যায়।
          </p>

          <h2>যা করা যাবে না</h2>
          <ul>
            <li>গালাগালি, হুমকি, হয়রানি, ঘৃণামূলক বা যৌন হয়রানির চিঠি বা chat message।</li>
            <li>নাম-ছাড়া চিঠিতে যোগাযোগ বা payment-এর তথ্য — ফোন বা payment নম্বর, email, link বা social handle দেওয়া।</li>
            <li>অন্যের পরিচয় ভান করা, spam, scam বা প্রতারণা — চিঠি, chat বা feed, যেখানেই হোক।</li>
            <li>কারো ব্যক্তিগত তথ্য (doxxing) ছড়ানো।</li>
            <li>Filter বা rate-limit ফাঁকি দেওয়ার চেষ্টা, bot দিয়ে চিঠি বা message পাঠানো।</li>
          </ul>
          <p>
            এসব হলে content আটকে বা সরিয়ে দেওয়া হতে পারে, প্রেরক block/ban
            হতে পারে, account বন্ধ হতে পারে।
          </p>

          <h2>তোমার দায়িত্ব</h2>
          <ul>
            <li>Password ও Google account নিরাপদে রাখো — এগুলো যার কাছে থাকবে, সে তোমার হয়ে sign in করতে পারবে।</li>
            <li>Wall বা feed-এ publish করা চিঠি ও reply সবার জন্য public — ভেবে publish করো। নাম-ছাড়া চিঠির মতো নয়, chat ও বন্ধুরা তোমার username-এর সঙ্গেই যুক্ত।</li>
            <li>
              খারাপ চিঠি, message বা মানুষকে report/block করো। মন খুব খারাপ
              লাগলে বা আত্মহত্যার চিন্তা এলে সাহায্য নাও: তোমার দেশের
              helpline খুঁজতে{' '}
              <a href="https://findahelpline.org" target="_blank" rel="noreferrer">findahelpline.org</a>,
              তাৎক্ষণিক বিপদে স্থানীয় জরুরি নম্বরে কল করো, অথবা বাংলাদেশে
              Kaan Pete Roi 09612-119911 (বিকেল ৩টা–রাত ৩টা)।
            </li>
          </ul>

          <h2>আমাদের প্রতিশ্রুতি</h2>
          <p>
            কে নাম-ছাড়া চিঠি পাঠিয়েছে আমরা কখনো বিক্রি করব না, hint দেব না,
            ভুয়া চিঠি বানাব না। Safety (report, block, filter) সবার জন্য
            free — কখনো paid হবে না। Premium থাকলে তা শুধু সাজসজ্জা
            (theme/badge)।
          </p>

          <h2>পরিষেবা</h2>
          <p>
            Grief "যেমন আছে" ভিত্তিতে দেওয়া হয়। আমরা moderation, নিরাপত্তা
            বা আইনি কারণে content সরাতে বা account বন্ধ করতে পারি। শর্ত
            বদলালে এই পৃষ্ঠায় জানানো হবে।
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}
