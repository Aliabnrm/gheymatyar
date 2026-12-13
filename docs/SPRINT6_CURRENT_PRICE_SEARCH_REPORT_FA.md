# گزارش اجرای جست‌وجوی قیمت جاری تأییدشده

تاریخ: 2026-12-13. برنچ: `feature/current-approved-price-search`.
baseline: `d5e4c95` از main، working tree پیش از شروع تمیز بود. commit/push انجام نشد.

## نتیجه برای فروشنده

صفحه `/current-prices` از ناوبری فضای کاری باز می‌شود. جست‌وجوی کد/نام با ارقام
فارسی/عربی، فیلتر Supplier/Brand/Availability و pagination سرور دارد. فقط pointer
جاری تأییدشده Supplier فعال سازمان نمایش داده می‌شود؛ قیمت، واحد، بسته، نسخه و
زمان تأیید روشن‌اند. لینک ردیف منبع مستقل از صفحه جدول، UUID همان Item را باز می‌کند.

در مرورگر واقعی V1 current، V2 rejected و V3 ready بررسی شد: جست‌وجوی ۰۰۰۱ دو
Supplier مستقل با قیمت ۱۰۰۰۰۰ و ۱۷۰۰۰۰ داشت. بعد از بازبینی و تأیید V3 از dialog
عادی، A به ۱۲۰۰۰۰ ریال و بسته ۵۰ تغییر کرد، SW-001 حذف و CAM-001 اضافه شد؛ B
همچنان ۱۷۰۰۰۰ و بسته ۱۰۰ بود. source link، فیلتر موجودی، Back، قطع سرویس و retry
موفق بودند. عرض ۳۹۰ نیز بررسی شد؛ عرض document از viewport بیشتر نبود. این آزمون
محدود UI است، نه ممیزی کامل accessibility یا همه مرورگرها.

## معماری و فایل‌های اصلی

- domain/current_price_search: value object query و reuse normalization موجود.
- application/current_price_dto/ports/queries: DTO و Protocol خواندن، use caseهای
  search، brands و source، مستقل از SQLAlchemy/FastAPI.
- infrastructure/current_price_reader: SQL tenant-scoped، join current/review/
  supplier/version/items و metadata منبع، ترتیب قطعی، count و LIMIT/OFFSET.
- presentation/current_price_*: auth/DI/query validation و responseهای Pydantic.
- middleware و error response: private/no-store برای GETهای جدید، شامل خطاها.
- frontend services/current-prices: API، Zod، camelCase، keys، hooks و AbortSignal.
- frontend features/current-prices: model خالص URL، hook تعامل و componentهای کوچک
  فرم/گزینه‌های صفحه‌بندی‌شده/جدول/لینک. shell و primitiveهای موجود reuse شده‌اند.
- version-item-source-panel و route نسخه: item_id از searchParams به lookup مستقیم
  همان snapshot می‌رسد، نه محاسبه offset از شماره ردیف Excel.
- Approval و Supplier update: invalidation namespace جدید؛ session lifecycle قبلی
  حفظ شده و با query واقعی برای late response تست می‌شود.

درخواست جست‌وجو هیچ فایل یا S3 objectی نمی‌خواند؛ خراب‌کردن get_object در integration
مانع search/source نشد. در هر پاسخ، count و rows در REPEATABLE READ READ ONLY
خوانده می‌شوند؛ تست Event-based بین count و rows، Approval واقعی را انجام می‌دهد.
قواعد Approval، ارز، Snapshot و identity Supplier تغییر نکرده‌اند.

## Migration و index

`20261213_0011_current_price_search_indexes.py` فقط extension pg_trgm و دو GIN روی
product_code_normalized و product_name_normalized اضافه می‌کند. داده canonical
یا pointer جابه‌جا نمی‌شود. downgrade فقط indexهای همین migration را حذف می‌کند؛
extension مشترک حذف نمی‌شود. برای production بزرگ زمان و قفل ساخت index باید پیش
از استقرار ارزیابی شود؛ concurrent deployment جدا ممکن است لازم باشد.

B-tree اضافی روی brand کنار گذاشته شد: برند Text آزاد است و index متن کامل ممکن
است محدودیت اندازه تازه‌ای روی مقادیر قبلاً مجاز تحمیل کند. indexهای scope موجود
برای برش فعلی و benchmark کفایت کردند.

دو مسیر بررسی شدند: migration از صفر به head در دیتابیس benchmark تازه، و ارتقا
از 0010 دارای V1 تأییدشده، V2 ردشده، V3 آماده و Supplier دوم. fingerprint تمام
ستون‌های Versions/Items/Reviews/Current/Audit پیش و پس از ارتقای نهایی برابر بود:
`f4d1857dd4eb644260821cb07a5468bf`. در هر دو schema نهایی Alembic check موفق بود.

## نتایج واقعی کنترل کیفیت

| کنترل | نتیجه |
|---|---|
| pytest، PostgreSQL واقعی، coverage config پروژه | 186 passed، 1 skipped |
| frontend Vitest | 174 passed در 51 فایل |
| Ruff lint | موفق |
| Ruff format check | 175 فایل، موفق |
| mypy strict | 142 فایل source، موفق |
| ESLint | موفق |
| TypeScript | موفق |
| Prettier check | موفق |
| Next production build | موفق، مسیر current-prices dynamic |
| Alembic upgrade/check | موفق؛ صفر و تاریخچه موجود |
| git diff --check | موفق |

تست skipشده `test_object_storage` است؛ RUN_OBJECT_STORAGE_INTEGRATION و MinIO واقعی
در دسترس نبودند. این skip موفقیت storage محسوب نمی‌شود. fixtureهای parser و API
با storage تست درون‌حافظه‌ای و PostgreSQL واقعی اجرا شدند.

در شروع Docker و DB محلی خاموش بودند. PostgreSQL 17 نصب‌شده در cluster موقت با
پورت جدا، بیرون از مخزن و بدون تغییر `.env` راه افتاد. اجرای اولیه تست‌های config
از cwd پروژه همچنین ۵ شکست ناشی از overrideهای `.env` توسعه در سناریوهای production
داشت. assertions ضعیف نشدند و `.env` تغییر نکرد؛ suite از cwd موقت بدون dotenv
توسعه، با DATABASE_URL دیتابیس آزمایشی و config coverage صریح اجرا و موفق شد.

فرمان‌های معادل quality gateها جدا اجرا شدند، نه ادعای اجرای make aggregate:

```text
uv run ruff check app tests
uv run ruff format --check app tests
uv run mypy app
uv run alembic upgrade head
uv run alembic check
uv run --project <repo>/backend pytest <repo>/backend/tests --cov-config=<repo>/backend/pyproject.toml -q
pnpm test
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
git diff --check
```

فرمان pytest بالا از cwd ایزوله و با DATABASE_URL آزمایشی اجرا شد. فایل next-env
تولیدی build از diff خارج شد؛ dependency یا lockfile جدیدی اضافه نشده است.

## نگاشت پذیرش به تست

| AC | شاهد اصلی | نتیجه |
|---|---|---|
| CPS-01/02/03 | test_current_prices_follow_pointer_not_latest_or_all_approved | موفق |
| CPS-04 | unit normalization + literal_search_and_deep_source | موفق |
| CPS-05 | filters_literal_search_and_deep_source، validation و count | موفق |
| CPS-06 | tenant_role_and_supplier_lifecycle، 401، source mismatch | موفق |
| CPS-07 | deep_source ردیف ۶۴ و source panel fixture ردیف ۶۷ | موفق |
| CPS-08 | read_keeps_one_snapshot_during_real_approval + read_only/isolation | موفق |
| CPS-09 | invalid_pointer_does_not_fallback + Supplier lifecycle | موفق |
| CPS-10 | current-prices-page، URL/submit/error/retry، آزمون مرورگر | موفق |
| CPS-11 | current-prices.hooks، session-cache، decision/supplier invalidation | موفق |
| CPS-12 | indexes_and_openapi، upgrade fingerprints و benchmark مستقل | موفق |

تعداد SQL برای limit=1 و limit=50 در integration برابر و bounded است؛ query به ازای
هر ردیف اضافه نمی‌شود. برای کنترل race از sleep تصادفی استفاده نشد. fixture مرجع
24/24 و summary/pack-size قبلی با assertionهای اصلی در suite کامل پاس شدند.

## سنجش کارایی

در دیتابیس تازه، ۱۰هزار current item از سه Supplier، ۶۰۰ historical/ready/rejected
و ۱۰۰ item سازمان دیگر ساخته شدند. هر سناریو ۵ warm-up و ۳۰ تکرار داشت.
بدترین p95 نهایی 109.40ms بود؛ پاسخ صفحه اول 30159 bytes و صفحه عمیق 30270 bytes.
هدف محلی 500ms محقق شد. transport درون‌پردازه‌ای ASGI است و تأخیر شبکه را ندارد؛
نه SLA production است و نه آزمون بار هم‌زمان. EXPLAIN فعلی indexهای scope را ترجیح
داد؛ استفاده همیشگی از GIN ادعا نمی‌شود. جزئیات و روش تکرار در
[گزارش benchmark](benchmarks/current-price-search-2026-12-13.md) هستند.

## دمو، آموزش و محدودیت‌ها

- [Spec](specs/current-approved-price-search.md)
- [ADR 0013](adr/0013-current-approved-price-search.md)
- [پرامپت اجرایی](codex/CURRENT_APPROVED_PRICE_SEARCH_IMPLEMENTATION_PROMPT_FA.md)
- [دموی قابل تکرار با فایل‌ها](demos/current-approved-price-search-demo-fa.md)
- [آموزش معماری با مثال همین کد](learning/current-price-search-architecture-fa.md)

فایل B با ابزار صفحه‌گسترده ساخته شد: کد text، پول integer، بدون formula و macro؛
render، style/formula checks و parser واقعی پروژه آن را بررسی کردند. A/V1/V2/V3
از fixtureهای موجود بدون تغییر reuse شدند. artifactهای موقت و screenshot وارد Git نشدند.

جست‌وجو realtime نیست؛ هر درخواست currentهای لحظه snapshot خودش را می‌خواند و
بین صفحات تغییر ممکن است. brand filter مقدار canonical دقیق است، نه ادغام هوشمند.
export، recent-change/risk، کاهش payload مقایسه فوری، restore backup و پایلوت واقعی
انجام نشده‌اند و خارج از این برش‌اند. پیش از داده مشتری، restore باید جداگانه عملاً
آزموده شود. اجرای واقعی MinIO و ممیزی کامل امنیت/دسترسی/مرورگر همه‌جانبه ادعا نمی‌شود.
