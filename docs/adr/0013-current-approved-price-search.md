# ADR 0013: نمای عملیاتی قیمت جاری تأییدشده

- وضعیت: پذیرفته‌شده طبق پرامپت تأییدشده کاربر
- تاریخ: 2026-12-13

## تصمیم

read model اختصاصی در ماژول price_lists، current pointer را با Supplier فعال،
Review APPROVED، Version، Item و metadata منبع با tenant scope join می‌کند.
latest و همه approvedها مرجع جست‌وجوی عملیاتی نیستند. غیرفعال‌سازی فقط نمای عملیاتی
را پنهان می‌کند و تاریخچه دست‌نخورده می‌ماند. inconsistency pointer خطای امن می‌دهد.

count و rows و اعتبار pointer در transaction کوتاه REPEATABLE READ READ ONLY
هستند. pagination بین درخواست‌ها live است، نه session snapshot؛ قفل write نداریم.
جست‌وجو از ستون‌های normalized موجود و LIKE escaped استفاده می‌کند. برای contains
کد/نام GIN pg_trgm افزوده و برای brand filter از indexهای scope نسخه موجود استفاده می‌شود؛ B-tree برای
contains ادعای شتاب نمی‌دهد. extension pg_trgm پیش‌نیاز migration است و ساخت آن
به نقش مجاز migration نیاز دارد. migration قیمت و متن canonical را تغییر نمی‌دهد.

API ردیف مشخص snapshot را مستقل از pagination با همان tenant/supplier/version/item
می‌خواند. این ردیف پس از تغییر current نیز به نسخه تاریخی خودش ارجاع می‌دهد.
GETهای جدید no-store هستند و هیچ وابستگی runtime به object storage ندارند.

در frontend، URL مرجع فیلتر اعمال‌شده است؛ RHF فرم محلی، TanStack Query داده سرور،
hook هماهنگی و component نمایش را نگه می‌دارند. cache namespace مستقل با lifecycle
نشست موجود پاک و پس از Approval یا Supplier update invalidate می‌شود.

## پیامدها و گزینه‌های ردشده

schema canonical، Approval و تاریخچه تغییر نمی‌کنند. migration فقط extension/index
است؛ extension مشترک در downgrade حذف نمی‌شود. برای داده بزرگ production ایجاد
index باید با پنجره استقرار مناسب یا migration concurrent جدا برنامه‌ریزی شود.
برند در مدل فعلی Text بدون سقف persisted است؛ B-tree روی متن کامل برند ممکن است
برای مقدار طولانیِ قبلاً مجاز، محدودیت اندازه entry تازه بسازد. بنابراین index
جدید روی brand ایجاد نمی‌شود و معنای قرارداد تاریخی برای بهینه‌سازی تغییر نمی‌کند.
Elasticsearch، projection قابل staleشدن، queue، cache خارجی، search session و
مرتب‌سازی/فیلتر همه ردیف‌ها در مرورگر برای این برش پیچیدگی غیرضروری دارند.
