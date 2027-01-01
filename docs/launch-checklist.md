# چک‌لیست انتشار اپ و سایت

قالب قابل استفاده برای همه‌ی پروژه‌ها. محل پیشنهادی: `docs/launch-checklist.md`

**وضعیت:** `[ ]` انجام نشده، `[~]` نیمه‌کاره، `[x]` انجام و تست شده، `[-]` لازم نیست (دلیل را بنویس)  
**اولویت:** 🔴 پیش از انتشار، 🟡 بهتر است باشد، ⚪ بعداً

**قانون برای agent:** وضعیت را فقط با دیدن کد تغییر بده و مسیر فایل را کنارش بنویس. موردی که فقط UI یا داده‌ی mock دارد `[~]` است. چیزی را از این فهرست بدون تأیید من نساز.

> بازبینی ۲۰۲۶-۱۲-۲۴ و audit تحویل: وضعیت‌ها از کد و تست‌های فعلی بررسی شده‌اند. `[~]` یعنی بخشی از کار یا تأیید خارجی/دستگاهی باقی مانده است. ادعا‌های قدیمی build/scan که برای این تحویل اجرا نشدند به `[~]` برگردانده شده‌اند؛ این فایل خودش کار بک‌اند، استور، قانونی یا دستگاه واقعی را انجام نمی‌دهد. وضعیت‌های فعلی و گیت‌ها در `docs/handoff.md` هستند.

## ۱. صفحه‌های حقوقی و اطلاعاتی
- [~] 🔴 L-01 حریم خصوصی (چه داده‌ای، چرا، تا کی، با چه کسی) — `src/mocks/contentStore.ts`, `src/screens/profile/ContentScreen.tsx`: صفحه و متن اولیه وجود دارد؛ متن نهایی، نسخه‌پذیری و تأیید حقوقی/عمومی هنوز باید بررسی شود.
- [~] 🔴 L-02 قوانین و مقررات استفاده — `src/mocks/contentStore.ts`, `src/screens/profile/ContentScreen.tsx`: صفحه قابل ویرایش وجود دارد؛ پذیرش و اعتبار قانونی متن هنوز تکمیل نیست.
- [ ] 🔴 L-03 قوانین لغو و بازگشت وجه — صفحه اختصاصی و متن نهایی وجود ندارد؛ `docs/decisions.md` D90 آن را به‌طور ضمنی اضافه نکرد.
- [ ] 🔴 L-04 تأیید قوانین هنگام ثبت‌نام (با ثبت نسخه و تاریخ) — مسیر ثبت نسخه/تاریخ پذیرش در `src/screens/auth/` و سرویس حساب کاربری پیاده نشده است.
- [~] 🔴 L-05 تماس با ما و راه پشتیبانی — `src/screens/profile/SupportScreen.tsx`, `src/mocks/supportStore.ts` و `src/screens/admin/AdminSupport.tsx`: تلفن و FAQ mock با ویرایش ادمین وجود دارد؛ کانال/آدرس پشتیبانی واقعی و انتشار عمومی هنوز تأیید نشده است.
- [~] 🟡 L-06 درباره‌ی ما — `src/screens/profile/ContentScreen.tsx`, `src/mocks/contentStore.ts`: صفحه درباره وجود دارد اما محتوای نهایی و انتشار عمومی آن تأیید نشده است.
- [~] 🟡 L-07 سوالات متداول و راهنما — `src/screens/profile/SupportScreen.tsx` و سرویس `content` صفحهٔ FAQ mock دارند؛ محتوای نهایی، انتشار عمومی و راهنمای کامل باقی است.
- [ ] 🟡 L-08 قوانین مخصوص طرف دوم (مثلاً صاحبان کسب‌وکار: کمیسیون، تسویه، تعلیق) — متن اختصاصی و پذیرش آن برای صاحب کسب‌وکار پیاده نشده است.

## ۲. حساب کاربری و داده
- [~] 🔴 A-01 خروج از حساب — mock و B2 API نشست را باطل می‌کنند؛ دستگاه واقعی در مسیر انتشار باید دوباره تست شود.
- [ ] 🔴 A-02 درخواست حذف حساب و داده‌ها (مشخص باشد چه چیزی می‌ماند، مثل سوابق مالی) — جریان حذف حساب/داده و سیاست نگهداری در کد وجود ندارد.
- [~] 🔴 A-03 ویرایش اطلاعات شخصی — `src/screens/profile/ProfileScreen.tsx`, `src/components/profile/AvatarUpload.tsx`: نام/آواتار editable است؛ تغییر شماره و تمام فیلدهای شخصی کامل نیست.
- [ ] 🟡 A-04 مدیریت نشست‌ها و خروج از همه‌ی دستگاه‌ها — مدیریت نشست‌های دیگر و logout-all در کد وجود ندارد.
- [ ] 🟡 A-05 تغییر شماره‌ی موبایل — تغییر شماره پس از ورود در `src/screens/profile/` و سرویس session پیاده نشده است.
- [~] 🔴 A-06 توضیح دلیل پیش از درخواست هر دسترسی (مکان، دوربین، اعلان) — توضیح/اقدام صریح مکان در `src/components/profile/LocationForm.tsx` و `src/components/home/NearestBusinessMap.tsx` وجود دارد؛ شرح دسترسی دوربین/اعلان و تأیید native کامل نیست.

## ۳. تجربه‌ی کاربر
- [~] 🔴 U-01 حالت‌های loading، خالی، خطا و بدون نتیجه — components مشترک و چند صفحه در `src/components/base/` و `src/screens/` پوشش دارند؛ همه مسیرها/خطاهای تو در تو کامل نیستند.
- [~] 🔴 U-02 حالت آفلاین و تلاش دوباره — `public/sw.js` shell آفلاین دارد؛ offline data/retry واقعی و آزمون شبکه قطع‌شده کامل نیست.
- [~] 🔴 U-03 صفحه‌ی ۴۰۴ و خطای غیرمنتظره — `src/components/base/AppErrorBoundary.tsx` خطای سراسری دارد؛ مسیر `*` در `src/App.tsx` به Home redirect می‌شود و صفحه ۴۰۴ اختصاصی ندارد.
- [~] 🔴 U-04 دکمه‌ی back اندروید و تأیید خروج — HashRouter fallback در `src/App.tsx` وجود دارد؛ confirm-exit و آزمون فیزیکی Android back باقی است.
- [~] 🟡 U-05 Splash و آیکون — `public/icons/`, `public/manifest.webmanifest` و پروژه Android وجود دارد؛ splash/native install روی دستگاه واقعی تأیید نشده است.
- [~] 🟡 U-06 معرفی اولیه (onboarding) — `src/screens/auth/RoleScreen.tsx` و gates شهر/نام وجود دارد؛ جریان نهایی و نسخه‌بندی onboarding باید با قوانین فعلی تأیید شود.
- [ ] 🟡 U-07 تنظیمات اعلان‌ها — inbox/read-state در `src/screens/profile/NotificationsScreen.tsx` وجود دارد ولی تنظیمات permission/push اعلان‌ها موجود نیست.
- [~] 🟡 U-08 دسترس‌پذیری (اندازه‌ی touch، کنتراست، فونت بزرگ) — touch targets و RTL/تم‌ها تا حدی تست شده‌اند؛ audit کامل contrast و font scaling باقی است.
- [ ] 🟡 U-09 صفحه‌ی تعمیرات سرور — صفحه maintenance/offline server در کد وجود ندارد.

## ۴. ارتباط با کاربر و نسخه‌ها
- [~] 🔴 V-01 مودال آپدیت اختیاری و اجباری — `src/components/release/`, `src/lib/releases.ts` و `src/lib/releases.test.ts`: سیاست mock/API و تست‌ها وجود دارد؛ store link و رفتار واقعی استور تأیید نشده است.
- [~] 🟡 V-02 تغییرات نسخه‌ها — `src/screens/profile/WhatsNewScreen.tsx` و سرویس releases وجود دارد؛ انتشار واقعی نسخه‌ها به backend/store وابسته است.
- [~] 🟡 V-03 انتقادات و پیشنهادات و گزارش مشکل — `src/screens/profile/FeedbackScreen.tsx`, `src/services/feedback/` و `src/screens/admin/AdminFeedback.tsx` با تست‌ها وجود دارد؛ backend واقعی لازم است.
- [ ] 🟡 V-04 درخواست امتیاز در استور — جریان request review/rating در استور پیاده نشده است.
- [~] ⚪ V-05 اشتراک‌گذاری اپ و deep link — `src/lib/share.ts` و HashRouter fallback وجود دارد؛ native share/deep link روی دستگاه واقعی تأیید نشده است.

## ۵. مدیریت (پنل ادمین)
- [~] 🔴 M-01 ویرایش صفحه‌های حقوقی و محتوا — `src/screens/admin/AdminContent.tsx` و `src/services/content/` وجود دارد؛ انتشار عمومی و اعتبار محتوای حقوقی باقی است.
- [~] 🔴 M-02 مدیریت و مسدودسازی کاربران — `src/screens/admin/AdminUsers.tsx` active/edit را دارد؛ backend enforcement و جریان حذف/مسدودسازی کامل باید تأیید شود.
- [~] 🔴 M-03 بررسی محتوای کاربران (نظر، عکس) — reviews در `src/screens/admin/BusinessDetail.tsx` فقط خواندنی است؛ moderation کامل نظر/عکس پیاده نشده است.
- [~] 🔴 M-04 نقش‌ها و دسترسی ادمین‌ها — قراردادها در `src/services/admin/` و `docs/decisions.md` D81 وجود دارد؛ نقش‌های باقی‌مانده و enforcement سرور کامل نیست.
- [~] 🟡 M-05 ثبت فعالیت ادمین — mock activity می‌نویسد؛ B3b-1 اقدام‌های تأیید/رد/تعلیق، ویرایش ادمین و بررسی تغییر دسته‌بندی را در `audit_log` ذخیره می‌کند و `GET /admin/activity` را برمی‌گرداند؛ بقیهٔ بخش‌های ادمین باقی است.
- [ ] 🟡 M-06 ارسال اعلان همگانی — broadcast notification در پنل ادمین وجود ندارد.

## ۶. امنیت و فنی (بیشتر در بک‌اند)
- [~] 🔴 S-01 کنترل دسترسی در سرور، نه فقط UI — guardهای mock و projectionهای `src/lib/businessAccess.ts` / `src/lib/businessPrivacy.ts` وجود دارد؛ B2 هویت نشست و `/me` را روی سرور اعمال می‌کند؛ B3a حریم تلفن/آدرس، فاصله از موقعیت تقریبی رزرو، و پنهان‌کردن کسب‌وکار تأییدنشده را روی خواندن کاتالوگ اعمال می‌کند؛ B3b-1 مالکیت کسب‌وکار/خدمت و اقدام ادمین را روی نوشتن کاتالوگ اعمال می‌کند؛ جزئیات عمومی حالت رزرو فقط برای ادمین دو مرحله‌ای آدرس دقیق را نشان می‌دهد؛ تغییر دسته‌بندی تأییدشده تا بررسی ادمین عمومی نمی‌شود؛ بقیهٔ دامنه‌ها باقی است.
- [x] 🔴 S-02 محدودیت ارسال OTP و تلاش ورود — B2 محدودیت Redis برای ارسال OTP، تلاش ناموفق رمز و IP، سقف ۵ تلاش OTP، و تست‌های مربوط را دارد. پیامک واقعی و بررسی production جداست.
- [~] 🔴 S-03 نبود کلید، رمز، داده‌ی mock و پنل dev در خروجی نهایی — `vite.config.ts`, `src/App.tsx`: guardهای API-family وجود دارد؛ اسکن‌های قدیمی API/Myket/Bazaar برای این handoff اجرا نشدند و باید قبل از انتشار دوباره اجرا شوند.
- [ ] 🔴 S-04 پشتیبان‌گیری خودکار و تست بازیابی — backup و restore test در repo/backend وجود ندارد.
- [~] 🔴 S-05 HTTPS و اعتبارسنجی فایل‌های آپلودی — validation سمت client در `src/components/management/BusinessLogoInput.tsx` و uploadهای admin وجود دارد؛ HTTPS deployment و validation سرور باقی است.
- [ ] 🔴 S-06 ثبت خطا و کرش (سرویس قابل استفاده در ایران) — فقط ErrorBoundary محلی وجود دارد؛ service گزارش crash/خطا یکپارچه نشده است.
- [ ] 🟡 S-07 آمار استفاده (با اعلام در حریم خصوصی) — analytics و اعلام مربوط در privacy وجود ندارد.
- [ ] 🔴 S-08 کلید امضای اندروید، با نسخه‌ی پشتیبان امن — کلید signing/backup در repo وجود ندارد؛ فقط پروژه Android و build debug موجود است.

## ۷. انتشار در بازار و مایکت
- [ ] 🔴 P-01 حساب توسعه‌دهنده در هر دو — حساب واقعی Myket/Bazaar در دسترس نیست؛ مالک پروژه باید آن را بسازد/تأیید کند.
- [~] 🔴 P-02 خروجی امضاشده، package name ثابت، version code افزایشی — package/version در `android/` تعریف شده است؛ خروجی signed و backup کلید موجود نیست.
- [~] 🔴 P-03 فقط دسترسی‌های لازم، با توضیح — AndroidManifest فقط INTERNET را declares می‌کند و pluginها اضافه می‌شوند؛ audit final permissions و explanation روی دستگاه باقی است.
- [~] 🔴 P-04 آیکون، اسکرین‌شات، توضیح کوتاه و کامل، اطلاعات پشتیبانی — آیکون‌های local وجود دارد؛ listing screenshots/description/support و حساب استور تکمیل نیست.
- [ ] 🔴 P-05 نشانی آنلاین حریم خصوصی — URL عمومی برای privacy در deployment وجود ندارد.
- [~] 🔴 P-06 حساب آزمایشی برای بررسی‌کننده (ورود OTP دارد) — accounts mock برای تست وجود دارد؛ حسابreviewer واقعی و OTP backend باید توسط مالک پروژه فراهم شود.
- [~] 🔴 P-07 بررسی قوانین پرداخت درون‌برنامه‌ای استورها — payment mock/local وجود دارد؛ real gateway و بررسی قوانین هر store انجام نشده است.
- [~] 🔴 P-08 آپدیت فقط از همان استور نصب — `src/config/stores.ts` و release policy platform-specific هستند؛ نصب/آپدیت واقعی از همان store تأیید نشده است.
- [ ] 🔴 P-09 خواندن آخرین نسخه‌ی قوانین انتشار پیش از ارسال — evidence/reading official latest rules قبل از submission ثبت نشده است.

## ۸. سایت
- [ ] 🔴 W-01 دامنه و SSL — دامنه/HTTPS production در repo وجود ندارد.
- [ ] 🔴 W-02 صفحه‌ی معرفی با لینک دانلود — landing page عمومی و download links در کد وجود ندارد.
- [~] 🔴 W-03 صفحه‌های بخش ۱ با آدرس عمومی — content pages در app وجود دارند؛ public URLs و deployment بخش ۱ آماده نیست.
- [~] 🟡 W-04 SEO: عنوان، توضیح، sitemap، robots، تصویر اشتراک‌گذاری — title/description در `index.html` وجود دارد؛ sitemap/robots/og:image و SEO deployment کامل نیست.
- [~] 🟡 W-05 favicon و PWA manifest — `index.html`, `public/manifest.webmanifest`, `public/icons/` وجود دارند؛ شامل‌شدن در buildهای API/store برای این handoff دوباره بررسی نشده است.

## ۹. کسب‌وکار و مالی (اگر پرداخت آنلاین دارد)
- [ ] 🔴 F-01 نماد اعتماد الکترونیکی (شرط‌هایش را بررسی کن) — وضعیت قانونی/نیاز ای‌نماد باید قبل از اتصال پرداخت واقعی توسط مالک پروژه بررسی شود.
- [~] 🔴 F-02 درگاه پرداخت و پیگیری تراکنش ناموفق — payment success/failure mock در `src/services/booking/` وجود دارد؛ `paymentHoldMinutes` و بازبینی همان موتور در creation/payment با `src/services/booking/availability.test.ts` تست شده‌اند؛ gateway واقعی، transaction server-side و reconciliation باقی است.
- [~] 🔴 F-03 رسید و تاریخچه‌ی پرداخت — ledger/finance در `src/services/settlement/` و management وجود دارد؛ receipt قانونی/رسمی و backend payment history کامل نیست.
- [~] 🔴 F-04 فرایند بازگشت وجه و تسویه — refund/settlement mock و تست‌ها وجود دارد؛ انتقال واقعی پول و تسویه backend/financial owner باقی است.
- [ ] 🟡 F-05 پیگیری وضعیت مالیاتی و ثبت کسب‌وکار — workflow مالیاتی/ثبت کسب‌وکار در کد وجود ندارد.
