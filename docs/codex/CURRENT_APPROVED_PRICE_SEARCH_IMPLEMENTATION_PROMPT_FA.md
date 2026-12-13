# پرامپت اجرایی جست‌وجوی قیمت جاری تأییدشده

این نسخه اجراییِ پرامپت بررسی‌شده در گفت‌وگوست. قرارداد تفصیلی و ACها در
[Spec](../specs/current-approved-price-search.md) و تصمیم معماری در ADR 0013 است.

قابلیت را end-to-end و Spec-driven روی `feature/current-approved-price-search`
بساز؛ نام برنچ codex نداشته باشد. AGENTS، READMEها، PRODUCT/DOMAIN/ARCHITECTURE،
API/SECURITY/TESTING، Sprint 6 و ADRهای 0009..0012 را بررسی کن. وضعیت Git و baseline
را ثبت و تغییرات کاربر را حفظ کن؛ reset/stash/clean، commit/push/deploy خودکار ممنوع.

فروشنده در `/current-prices` با کد/نام و فیلتر Supplier/Brand/Availability، فقط
قیمت‌های pointer جاری APPROVED از Supplier فعال سازمان نشست را ببیند. latest،
ready، rejected و approved تاریخی وارد نتیجه نشوند. کد مشترک دو Supplier مستقل
بماند. Approval جدید کالاهای Supplier را جایگزین کند؛ inactive فقط نما را پنهان کند.

normalization موجود برای ارقام فارسی/عربی، ي/ی، ك/ک و فاصله reuse شود؛ leading zero،
نشانه کد و integer IRR حفظ شوند؛ LIKE literal escaped باشد. فیلتر/مرتب‌سازی/count
و pagination واقعی سمت سرور، query محدود و بدون N+1 لازم است.

API `/api/v1/current-prices` و `/brands`، schema صریح، metadata نسخه و approved_at،
ردیف منبع مستقیم و امن، GET no-store و tenant isolation کامل بساز. فایل/MinIO را
برای جست‌وجو نخوان؛ raw_row و object key و actor email در لیست منتشر نشوند.
خواندن count/rows در snapshot کوتاه سازگار؛ pagination بین درخواست‌ها live است.

ساختار modular monolith و جهت وابستگی حفظ شود. frontend feature-oriented، strict
TS، RHF/Zod/TanStack، apiRequest، primitives و Prettier موجود را reuse کند؛ logic
در model/hook و UI کوچک بماند. URL/Back/Forward/reset، loading/empty/error/retry،
RTL/accessibility، unit/pack مستقل و لینک واقعی ردیف خارج صفحه اول را کامل کن.
Approval و Supplier update کش نتایج را invalidate کنند؛ session cleanup حفظ شود.

ابتدا تست failing، سپس implementation؛ PostgreSQL واقعی، unit/API/component،
مقایسه snapshot تحت race با synchronization، migration از صفر/داده تاریخی و index
را تست کن. baseline 24/24 و شمارش‌های مرجع تغییر نکنند. benchmark ایزوله حداقل
۱۰هزار current item، ۵ warmup/۳۰ اندازه‌گیری، p50/p95/bytes/query plan و هدف محلی
p95≤500ms ثبت شود؛ عدد اجرا‌نشده را پاس معرفی نکن.

demo V1 جاری/V2 ردشده/V3 آماده و Supplier دوم با کد 0001، قیمت/بسته متفاوت،
تعویض current، حذف/اضافه، inactive و source link را با داده ساختگی و workflow عادی
ارائه کن. AI، export، سود، quote، queue، realtime، کوچک‌سازی compare و پایلوت واقعی
خارج محدوده‌اند؛ restore backup قبل پایلوت فقط checklist مستقل است.

تمام quality gateهای backend/frontend، build، migration و diff check را اجرا و
passed/failed/skipped را از خروجی واقعی ثبت کن. Spec، API/OpenAPI، اسناد محصول/دامنه/
معماری/تست/roadmap، راهنمای demo و گزارش پایان را به‌روز کن. به Spec بسنده نکن؛
اگر بخشی در محیط تأیید نشد، محدودیت را روشن بگو و ناقص را کامل معرفی نکن.
