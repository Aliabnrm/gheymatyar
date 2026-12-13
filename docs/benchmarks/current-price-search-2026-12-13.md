# سنجش جست‌وجوی قیمت جاری — ۲۰۲۶-۱۲-۱۳

## محیط و روش

- macOS 27.0.1، arm64، PostgreSQL 17.11 Homebrew، Python 3.12.
- دیتابیس تازه و ایزوله `cps_final_benchmark`، بدون داده مشتری.
- سه Supplier با مجموع ۱۰٬۰۰۰ Item جاری APPROVED؛ ۶۰۰ Item تاریخی/ردشده/آماده
  و ۱۰۰ Item جاری سازمان دیگر نیز وجود دارند.
- هر سناریو ۵ warm-up و ۳۰ اندازه‌گیری sequential؛ صفحه حداکثر ۵۰ ردیف.
- HTTP از ASGITransport به FastAPI و PostgreSQL واقعی؛ شامل auth، SQL و serialization
  و middleware است، اما تأخیر شبکه و مرورگر را شامل نمی‌شود.
- Draftهای ساختگی مستقیم در DB seed می‌شوند تا parsing XLSX در زمان read وارد نشود.
  ساخت snapshot و Approval با endpoint واقعی انجام و pointer مستقیم patch نمی‌شود.
- storage در benchmark استفاده نمی‌شود؛ این benchmark آزمون upload یا S3 نیست.

## نتیجه ثبت‌شده

| سناریو | p50 ms | p95 ms | JSON bytes | SQL با auth و SET TRANSACTION |
|---|---:|---:|---:|---:|
| صفحه اول | 49.29 | 52.13 | 30159 | 5 |
| کد C-00123 | 44.93 | 47.89 | 1894 | 5 |
| بخشی از کد 0123 | 46.95 | 76.62 | 20000 | 5 |
| نام فارسی با حروف عربی و رقم فارسی | 50.50 | 52.07 | 30159 | 5 |
| Supplier + Brand + Availability + نام | 24.88 | 26.31 | 30229 | 6 |
| نتیجه خالی | 52.79 | 109.40 | 89 | 5 |
| offset=9950 | 61.96 | 105.61 | 30270 | 5 |

هدف اولیه محلی p95≤500ms در این اجرا محقق شد. این اعداد SLA production، آزمون
هم‌زمانی سنگین یا مقایسه با پاسخ ۱۶مگابایتی endpoint دیگری نیستند. پاسخ ۵۰تایی
با نام‌های طولانی ممکن است اندازه متفاوت داشته باشد.

پس از seed، نسخه تازه با ۳۳۳۴ Item ساخته و از API عادی تأیید شد؛ جست‌وجوی
`C-00123` در Supplier اول، UUID نسخه جدید و قیمت ۲۰۰۱۲۳ را برگرداند. سایر Supplierها
pointer مستقل داشتند.

## EXPLAIN ANALYZE BUFFERS

بعد از تعویض نسخه، plan دو query داده نیز بررسی شد:

- کد: planning=17.851ms، execution=1.985ms، ۳ ردیف؛ index استفاده‌شده
  `uq_price_list_items_tenant_version_code`؛ ۴۷۸ shared hit block.
- نام: planning=23.824ms، execution=2.112ms، ۵۰ ردیف؛ indexهای scope نسخه و
  `uq_suppliers_organization_normalized_name`؛ ۱۷۵ shared hit block.

در این dataset، planner indexهای scope موجود را به GIN ترجیح داد. وجود pg_trgm
به معنی استفاده همیشگی از آن نیست؛ selective بودن عبارت، اندازه داده و هزینه join
بر انتخاب اثر دارند. ساخت GIN برای contains است و B-tree را شتاب‌دهنده عمومی
`%contains%` معرفی نمی‌کنیم. عدد endpoint با عدد اجرای یک query متفاوت است.

## تکرار

از پوشه backend، روی دیتابیس تازه آزمایشیِ migrateشده:

```bash
APP_ENV=test DATABASE_URL=<isolated-test-database-url> uv run python -m tests.performance.current_price_search
```

نام دیتابیس باید به `_test` یا `_benchmark` ختم شود؛ script خارج از APP_ENV=test
متوقف می‌شود. هر اجرا سازمان‌های ساختگی تازه می‌سازد و داده موجود را پاک نمی‌کند.
برای اعداد قابل مقایسه دیتابیس مستقل تازه بسازید، نه دیتابیس توسعه یا مشتری.
