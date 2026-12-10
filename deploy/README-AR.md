# سلة البركات: نشر الموقع ولوحة الأخبار على دومينين فرعيين

الحزمة فيها مجلدين:

| المجلد | وين يروح | الرابط |
|---|---|---|
| `site/` | الموقع العام | https://new.b-basket.com |
| `admin/` | لوحة التحكم بالأخبار (PHP) | https://admin.b-basket.com |

الدومين الأساسي b-basket.com ما يتغير ولا تلمسه لين تقول الموقع جاهز (الخطوة 8).

> المفترض أن استضافة قودادي هي cPanel وتدعم PHP 7.4 أو أحدث. إذا كانت نوع ثاني (VPS مثلًا) قل لي وأعدّل الدليل.

---

## 1) أنشئ الدومينين الفرعيين في cPanel
من cPanel > Domains (أو Subdomains):
- `new.b-basket.com` مجلده `public_html/new`
- `admin.b-basket.com` مجلده `public_html/admin`

## 2) أضف السجلات في Cloudflare
DNS > Add record، نوع **A**:
- الاسم `new`، العنوان = IP الاستضافة (تلقاه في cPanel يمين الصفحة: Shared IP Address)
- الاسم `admin`، نفس العنوان

التشفير: SSL/TLS > Overview > اختر **Full**. (يحتاج شهادة على الاستضافة: AutoSSL في cPanel أو Cloudflare Origin Certificate.) وضع Flexible يشتغل كذلك لكنه أضعف.
**لا تضيف** قاعدة "إجبار https" داخل ملفات .htaccess، لأن Cloudflare يتولاها وتكرارها يسبب حلقة تحويل.

## 3) ارفع الملفات
من cPanel > File Manager، فعّل Show Hidden Files (علشان ملفات .htaccess)، ثم:
- محتويات `site/` داخل `public_html/new`
- محتويات `admin/` داخل `public_html/admin`
- ملف الفيديو `hero-scrub.mp4` داخل `public_html/new/assets/` (**ما قدرت أضمّنه بالحزمة**. بدونه تظهر صورة ثابتة مكانه والموقع يشتغل عادي).

تأكد أن المجلدين `admin/data` و `admin/uploads` قابلين للكتابة (صلاحية 755، أو 775 إذا طلعت رسالة خطأ).
وأن نسخة PHP من MultiPHP Manager هي 7.4 أو أحدث، وفيها الإضافات: gd و mbstring و fileinfo.

## 4) أول دخول للوحة
افتح https://admin.b-basket.com وتطلع لك صفحة الإعداد.
- **رمز الإعداد** تلقاه داخل `admin/api/config.php` (السطر `setup_token`).
- اختر اسم مستخدم وكلمة مرور قوية (10 أحرف فأكثر، فيها حرف ورقم).
بعد إنشاء الحساب تنقفل صفحة الإعداد ولا أحد يقدر يستخدمها.

## 5) جرّب
أضف خبرًا من اللوحة ثم افتح https://new.b-basket.com وروح لقسم الأخبار. يظهر خلال دقيقة تقريبًا.
المسودات ما تظهر للزوار. الصور تتصغر تلقائيًا وتنحذف إذا حذفت الخبر.

## 6) حماية الموقع من محركات البحث (مرحلة التجربة)
الموقع الحالي عليه noindex (وسم في index.html + ملف robots.txt + سطر في .htaccess) علشان ما يظهر بقوقل قبل الإطلاق.

## 7) نصائح أمان
- القفل: 5 محاولات دخول خاطئة من نفس العنوان، أو 30 من الجميع، توقف الدخول 15 دقيقة.
- ممكن تحمي `admin.b-basket.com` أكثر بـ Cloudflare Access (قائمة بريد مسموحة) من قسم Zero Trust.
- النسخ الاحتياطي: كل الأخبار موجودة في `admin/data` و `admin/uploads`. انسخهم دوريًا.
- نسيت كلمة المرور؟ احذف الملف `admin/data/auth.data.php` من File Manager وترجع صفحة الإعداد (تحتاج رمز الإعداد من config.php).

## 8) لما الموقع يكتمل: التحويل للدومين الأساسي
1. من cPanel خلّ المجلد الأساسي لـ b-basket.com يشير لمحتويات `site/` (انسخ نسخة احتياطية من الموقع القديم قبلها).
2. من Cloudflare غيّر سجلات `@` و `www` لتشير لنفس الاستضافة إذا لزم.
3. في ملفات الموقع الجديد: احذف سطر `noindex` من index.html، واستبدل robots.txt بـ `User-agent: *` ثم `Allow: /`، وامسح كتلة STAGING من .htaccess.
4. في `admin/api/config.php`: غيّر `site_url` للدومين الأساسي. (الدومينات `b-basket.com` و `www.b-basket.com` موجودة أصلًا في `allowed_origins`.)
5. لوحة التحكم تبقى على `admin.b-basket.com` كما هي.

## استكشاف الأخطاء
- الأخبار ما تظهر بالموقع: افتح https://admin.b-basket.com/api/news.php. لازم يطلع JSON فيه `"ok":true`. إذا طلع، تأكد أن دومين الموقع مكتوب في `allowed_origins`، وأن `config.js` في الموقع يشير لنفس الرابط.
- خطأ 500: غالبًا نسخة PHP قديمة أو إضافة ناقصة.
- "no_gd" عند رفع صورة: فعّل إضافة GD من cPanel > Select PHP Version.

## وش تم اختباره وما تم
- تم اختباره محليًا على PHP 8.3: الإعداد وتسجيل الدخول والخروج وتغيير كلمة المرور، حماية CSRF، قفل المحاولات، إضافة/تعديل/حذف الأخبار، رفع الصور (JPG وPNG وWebP) ورفض الملفات المزيفة والمفخخة، قص الصور وتصغيرها، منع قراءة ملفات البيانات، حماية CORS، وعرض الأخبار بالموقع بالعربي والإنجليزي مع عدم تنفيذ أي كود مكتوب داخل النص.
- **ما تم اختباره** على استضافة قودادي وApache وCloudflare الحقيقية. بعد الرفع تأكد أن https://admin.b-basket.com/data/news.data.php يعطي خطأ أو صفحة فاضية، وأن فتح أي ملف .php داخل uploads غير ممكن.

---

## الربط مع GitHub (مستودع sallat-albarakat، فرع `subdomain-deploy`)
- المستودع عام، فلذلك **ملف `config.php` الحقيقي (فيه رمز الإعداد) غير مرفوع**. المرفوع فقط `config.example.php`.
- في cPanel: Git Version Control > Create، ضع رابط المستودع `https://github.com/bn1sharaf/sallat-albarakat` وجهّز الفرع `subdomain-deploy`، ثم Deploy HEAD Commit. ملف `.cpanel.yml` ينسخ الموقع إلى `public_html/new` واللوحة إلى `public_html/admin`.
- أول نشر ينشئ `admin/api/config.php` برمز إعداد عشوائي. افتحه من File Manager وانسخ الرمز.
- بعدها أي تحديث تدفعه لـ GitHub تعمل له Deploy من cPanel، وما يتأثر الأخبار ولا الصور ولا الحساب.
- ملاحظة: ملف `.cpanel.yml` ما جُرّب على الاستضافة الحقيقية.
- الموقع القديم على `main` ما تغيّر.
