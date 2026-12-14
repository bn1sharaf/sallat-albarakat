# سلة البركات: الموقع + لوحة الأخبار (Cloudflare)

| الجزء | وين يشتغل | الرابط |
|---|---|---|
| الموقع العام (`deploy/site`) | استضافة الشركة (قودادي) | https://new.b-basket.com |
| لوحة التحكم + الـAPI (`cf/`) | Cloudflare Worker | https://adminw.b-basket.com |
| قاعدة البيانات (الأخبار، الصور، الحساب) | Cloudflare D1 | بدون رابط عام |

الموقع يقرأ الأخبار من `https://adminw.b-basket.com/api/news` (المنشور فقط). الدومين الأساسي b-basket.com ما يتغير لين تقول الموقع جاهز (الخطوة 6).

## 1) أنشئ قاعدة البيانات
Cloudflare Dashboard > Storage & Databases > D1 > Create database. الاسم `bb-news`.
افتح Console للقاعدة والصق محتوى الملف `cf/schema.sql` ونفّذه. بعدها انسخ **Database ID**.
ضعه في `cf/wrangler.toml` مكان `REPLACE_WITH_D1_DATABASE_ID` (تعدّله من GitHub مباشرة أو ترسله لي وأعدّله).

## 2) اربط الـWorker بـGitHub
Workers & Pages > Create > Import a repository > اختر `sallat-albarakat`.
- الفرع: `subdomain-deploy`
- Root directory: `cf`
- Deploy command: `npx wrangler deploy`
اسم الـWorker لازم يكون `bb-admin` (نفس الاسم داخل wrangler.toml).
أي دفع جديد على الفرع ينشر تلقائيًا.

## 3) رمز الإعداد (سر)
Worker `bb-admin` > Settings > Variables and Secrets > Add > النوع **Secret**:
الاسم `SETUP_TOKEN` والقيمة نص عشوائي طويل (16 حرف فأكثر). هو اللي يفتح لك صفحة الإعداد أول مرة، وما ينكتب بأي ملف في GitHub.

## 4) الدومين
ملف wrangler.toml فيه `adminw.b-basket.com` كدومين مخصص، وCloudflare يضيف سجل DNS لحاله (لازم ما يكون عندك سجل قديم باسم `adminw`).

## 5) أول دخول
افتح https://adminw.b-basket.com، أدخل رمز الإعداد، اختر اسم مستخدم وكلمة مرور (10 أحرف فأكثر، فيها حرف ورقم). بعدها تنقفل صفحة الإعداد.
أضف خبرًا ثم افتح https://new.b-basket.com وروح لقسم الأخبار (يظهر خلال دقيقة).

## الموقع على استضافة الشركة
- ارفع محتوى `deploy/site` على مجلد الدومين `new.b-basket.com` (File Manager)، أو من cPanel > Git Version Control على نفس المستودع والفرع ثم Deploy HEAD Commit (ملف `.cpanel.yml` ينسخه إلى `public_html/new`).
- سجل DNS في Cloudflare: نوع A، الاسم `new`، يشير لعنوان الاستضافة. التشفير Full.
- الموقع حاليًا عليه noindex علشان ما يظهر بقوقل قبل الإطلاق.

## 6) لما الموقع يكتمل (التحويل للدومين الأساسي)
1. اجعل b-basket.com يشير لمحتوى `deploy/site`.
2. احذف سطر `noindex` من index.html، واستبدل robots.txt بـ `User-agent: *` و`Allow: /`، وامسح كتلة STAGING من .htaccess.
3. `ALLOWED_ORIGINS` في wrangler.toml فيه الدومين الأساسي أصلًا. غيّر `SITE_URL` إذا حبيت.
4. اللوحة تبقى على adminw.b-basket.com.

## أمان وصيانة
- 5 محاولات دخول خاطئة من نفس العنوان أو 30 من الجميع توقف الدخول 15 دقيقة.
- يفضّل حماية `adminw.b-basket.com` بـCloudflare Access (Zero Trust) بقائمة بريد مسموحة.
- نسخة احتياطية: `npx wrangler d1 export bb-news --remote --output=backup.sql`. وD1 فيه Time Travel لاسترجاع آخر 30 يوم.
- نسيت كلمة المرور؟ من Console القاعدة نفّذ `DELETE FROM users; DELETE FROM sessions;` فترجع صفحة الإعداد (تحتاج SETUP_TOKEN).
- الصور تتصغّر داخل المتصفح (حد أقصى 1600 بكسل) وتنحفظ داخل القاعدة، لذلك لا تحتاج R2.
- لو طلع خطأ CPU عند الدخول في الخطة المجانية، خفّض `PBKDF2_ITERS` في wrangler.toml (مثلًا 50000)، أو استخدم خطة Workers المدفوعة.

## وش تم اختباره وما تم
- تم اختباره محليًا (Wrangler + D1 محلية): الإعداد والدخول والخروج وتغيير كلمة المرور، CSRF والتحقق من الأصل، قفل المحاولات، إضافة/تعديل/حذف الأخبار، رفع وعرض الصور مع رفض الملفات المزيفة، CORS، وعرض الأخبار بالموقع بالعربي والإنجليزي بدون تنفيذ أي كود داخل النص.
- **ما تم اختباره** على حساب Cloudflare الحقيقي: ربط GitHub، الدومين المخصص، حدود الخطة المجانية، وملف `.cpanel.yml` على قودادي.
