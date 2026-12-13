# معماری جست‌وجوی قیمت جاری با مثال قیمت‌یار

## ۱. اول تعریف درست داده، بعد صفحه جست‌وجو

جدیدترین نسخه الزاماً معتبر نیست. اگر V1 تأییدشده، V2 ردشده و V3 آماده باشد،
تیم فروش باید V1 را ببیند. به همین دلیل query از current pointer شروع می‌شود و
Review=APPROVED را هم می‌سنجد. کد 0001 از A و B دو کالا در دو هویت Supplier است؛
`DISTINCT product_code` اشتباه است و یکی از قیمت‌ها را حذف می‌کند.

## ۲. هر لایه یک مسئولیت

```text
فرم/جدول → hook تعامل → service + Zod → HTTP router
                                         ↓
                                    application use case
                                         ↓
                                    read port (Protocol)
                                         ↓
                                 SQLAlchemy read adapter → PostgreSQL
```

- domain/current_price_search: query canonical، مستقل از وب و دیتابیس.
- application/current_price_dto و current_price_ports: داده تایپ‌شده و قرارداد خواندن.
- application/current_price_queries: هماهنگی نیاز مشخص کاربر، بدون SQL یا HTTP.
- infrastructure/current_price_reader: joinهای tenant-scoped، فیلتر، ترتیب و pagination.
- presentation/current_price_schemas/router: validation ورودی، نشست، DI و پاسخ استاندارد.
- frontend service: فقط HTTP و اعتبارسنجی/تبدیل پاسخ snake_case به camelCase.
- feature model: parsing و serialization خالص URL، بدون React یا fetch.
- feature hook: هماهنگی query و navigation؛ component فقط فرم/جدول و state نمایشی.

Protocol کمک می‌کند use case به «قرارداد خواندن» وابسته باشد، نه SQLAlchemy.
این Dependency Inversion است، نه پیشنهاد microservice یا abstraction عمومی.
چند خط handler ساده در JSX و map نمایشی، business logic محسوب نمی‌شوند.

## ۳. چرا read model اختصاصی؟

جست‌وجو به همه snapshotها یا بازخوانی Excel نیاز ندارد؛ فقط چند ستون از currentهای
سازمان می‌خواهد. adapter این‌ها را در SQL join و LIMIT می‌کند. مرورگر فقط یک صفحه
می‌گیرد؛ نه همه قیمت‌ها و نه raw_row. تعداد query با تعداد Supplier یا Item رشد
خطی نمی‌کند؛ N+1 نداریم. storage فقط برای upload و جریان‌های مربوط به فایل لازم است.

## ۴. count درست با ردیف درست

فرض کنید count با V1 خوانده شود و وسط کار دیگری V3 را تأیید کند. اگر rows با
snapshot تازه خوانده شوند، تعداد و کالاهای پاسخ به دو لحظه تعلق دارند.
REPEATABLE READ READ ONLY در transaction کوتاه، تمام خواندن‌های یک پاسخ را روی
یک snapshot نگه می‌دارد. تست با Event اجرا را میان count و rows متوقف و Approval
واقعی را انجام می‌دهد؛ نتیجه همان V1 سازگار می‌ماند، درخواست بعد V3 را می‌بیند.
این تضمین مربوط به یک پاسخ است، نه تمام صفحات یک جست‌وجوی چنددقیقه‌ای.

## ۵. امنیت در SQL، نه فقط در دکمه‌ها

organization از نشست می‌آید. هر join و lookup با organization و شناسه‌های مرتبط
محدود می‌شود؛ UUID داشتن، مجوز نیست. count و برندها نیز داده حساس‌اند و tenant
scope دارند. منبع tenant دیگر دقیقاً مانند منبع ناموجود است. no-store جلوی cache
عمومی HTTP را می‌گیرد؛ متن Excel با React escape می‌شود و SQL پارامتری است.

## ۶. URL، فرم و cache سه چیز متفاوت‌اند

RHF ورودیِ در حال ویرایش را نگه می‌دارد. URL فیلتر اعمال‌شده است. TanStack Query
نتیجه سرور را با کلید شامل همان فیلترها/page نگه می‌دارد. Enter یا submit URL را
عوض و offset را صفر می‌کند؛ Back/Forward فرم متناظر را بازسازی می‌کند.
قیمت در localStorage یا state سراسری دستی ذخیره نمی‌شود.

AbortSignal درخواست قبلی را لغو می‌کند و query key مانع جایگزینی جست‌وجوی جدید با
پاسخ دیررس قبلی می‌شود. پس از Approval یا Supplier update، cache کاتالوگ invalidate
می‌شود؛ خروج/تغییر نشست همه namespaceهای خصوصی را پاک می‌کند. خطای refetch نباید
با جدول قبلی پنهان شود. staleTime=0 به معنی «تضمین realtime» نیست.

## ۷. منشأ دقیق با شناسه پایدار

شماره ردیف Excel، index آرایه نیست؛ header و ردیف خالی می‌توانند فاصله بسازند.
لینک منبع UUID همان Item و Version را حمل می‌کند و endpoint مستقیم همان snapshot
را می‌خواند. حتی اگر Item در صفحه دوم باشد یا بعداً current تغییر کند، لینک قدیمی
معنای خودش را حفظ می‌کند. این traceability است، بدون دانلود عمومی فایل.

## ۸. index را اندازه بگیر، حدس نزن

B-tree موجود tenant/version/code برای scope و ترتیب مفید است. contains با wildcard
ابتدایی معمولاً از B-tree جست‌وجوی متنی سود نمی‌برد؛ pg_trgm/GIN برای این الگو اضافه
شده است. با این حال planner در dataset فعلی گاهی index scope را ارزان‌تر تشخیص داد.
EXPLAIN، benchmark و تعداد query شاهدند، نه صرف وجود اسم index.
روی brand آزاد B-tree جدید نگذاشتیم تا محدودیت اندازه entry، داده قبلاً مجاز را نشکند.

## ۹. تست چه چیزی را ثابت کرد؟

unit normalization را؛ integration روی PostgreSQL، query و tenancy و race را؛
component، تعامل و وضعیت‌ها را؛ مرورگر، اتصال واقعی UI/API/DB را؛ benchmark، یک
اندازه‌گیری قابل تکرار محلی را. هیچ‌کدام به‌تنهایی جای بقیه نیستند. mock شدن storage
در تست به معنی تأیید MinIO نیست، و benchmark درون‌پردازه‌ای SLA شبکه نیست.
