import { TopBar, Footer } from '../ui';

export const metadata = {
  title: 'Terms — Grief',
  description: 'Grief ব্যবহারের শর্তাবলি।',
};

export default function Terms() {
  return (
    <main className="wrap">
      <TopBar />
      <div className="prose fade-up">
        <h1 className="serif" style={{ fontSize: 34, marginTop: 14 }}>Terms of Use</h1>
        <p>ব্যবহারের শর্তাবলি · সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬</p>

        <h2>Grief কী</h2>
        <p>
          Grief নাম-ছাড়া চিঠি পাঠানো ও পাওয়ার জায়গা। এখানে মনের কথা বলা যায়,
          কিন্তু হয়রানি করা যায় না। বয়স হতে হবে 16+।
        </p>

        <h2>যা করা যাবে না</h2>
        <ul>
          <li>গালাগালি, হুমকি, হয়রানি, ঘৃণামূলক বা যৌন হয়রানির চিঠি।</li>
          <li>চিঠিতে ফোন/bKash/Nagad নম্বর, email, link বা social handle দেওয়া।</li>
          <li>অন্যের পরিচয় ভান করা, spam, scam বা প্রতারণা।</li>
          <li>কারো ব্যক্তিগত তথ্য (doxxing) ছড়ানো।</li>
          <li>Filter বা rate-limit ফাঁকি দেওয়ার চেষ্টা, bot দিয়ে চিঠি পাঠানো।</li>
        </ul>
        <p>
          এসব হলে চিঠি আটকে যাবে, প্রেরক block/ban হতে পারে, account বন্ধ হতে পারে।
        </p>

        <h2>তোমার দায়িত্ব</h2>
        <ul>
          <li>PIN গোপন রাখো — PIN হারালে PIN-only account-এর চিঠি ফেরত পাওয়া যাবে না।</li>
          <li>Wall-এ publish করা চিঠি+reply সবার জন্য public — ভেবে publish করো।</li>
          <li>খারাপ চিঠি পেলে report/block করো; মন খুব খারাপ লাগলে
            Kaan Pete Roi (09612-119911, বিকেল ৩টা–রাত ৩টা) বা জরুরিতে 999।</li>
        </ul>

        <h2>আমাদের প্রতিশ্রুতি</h2>
        <p>
          কে চিঠি পাঠিয়েছে আমরা কখনো বিক্রি করব না, hint দেব না, ভুয়া চিঠি বানাব না।
          Safety (report, block, filter) সবার জন্য free — কখনো paid হবে না।
          Premium থাকলে তা শুধু সাজসজ্জা (theme/badge)।
        </p>

        <h2>পরিষেবা</h2>
        <p>
          Grief "যেমন আছে" ভিত্তিতে দেওয়া হয়। আমরা moderation, নিরাপত্তা বা
          আইনি কারণে content সরাতে বা account বন্ধ করতে পারি। শর্ত বদলালে এই
          পৃষ্ঠায় জানানো হবে।
        </p>

        <h2>English summary</h2>
        <p>
          Grief is for anonymous letters, ages 16+. No harassment, threats,
          hate, sexual harassment, contact details in letters, impersonation,
          spam, scams, or doxxing. Violations may be filtered, blocked, or
          banned. Keep your PIN secret. We will never sell sender identity,
          offer hints, or fake letters; safety features are always free.
        </p>
      </div>
      <Footer />
    </main>
  );
}
