# Spec: جست‌وجوی قیمت جاری تأییدشده

وضعیت: پیاده‌سازی و کنترل‌های مرتبط تکمیل؛ برش مستقل از Sprint 6.
اتصال MinIO واقعی و restore backup پایلوت در این اجرا تأیید نشده‌اند.

## هدف و محدوده

فروشنده در `/current-prices` کد یا نام کالا را پیدا می‌کند و قیمت صحیح ریالی،
تأمین‌کننده، واحد، تعداد بسته، نسخه، زمان تأیید و ردیف منبع را می‌بیند.
export، تغییرات اخیر، سود، AI، پیش‌فاکتور، notification و بهینه‌سازی مقایسه فوری
خارج از این برش‌اند. تأیید داخلی تضمین قیمت بازار یا موجودی لحظه‌ای نیست.

## قواعد داده

- مجموعه مجاز: current pointer سازمان نشست، Supplier فعال و Review همان Version
  با وضعیت APPROVED. latest و approved تاریخی جایگزین pointer نیستند.
- کد یکسان از دو Supplier مستقل است. نبود current نتیجه‌ای ندارد.
- ready/rejected نتیجه را تغییر نمی‌دهد؛ Approval جدید مجموعه Supplier را جایگزین می‌کند.
- غیرفعال‌سازی فقط نما را پنهان می‌کند؛ فعال‌سازی همان current قبلی را برمی‌گرداند.
- pointer ناسازگار در scope فعال درخواست، خطای CURRENT_PRICE_VERSION_INVALID با 409
  می‌دهد؛ fallback یا پنهان‌سازی ناسازگاری مجاز نیست.
- GET هیچ داده تاریخی، تصمیم، pointer یا audit نمی‌نویسد و فایل را دوباره نمی‌خواند.

## قرارداد

`GET /api/v1/current-prices` برای OWNER/OPERATOR دارای نشست:

- q پیش‌فرض خالی و حداکثر ۱۲۰ نویسه؛ literal substring کد OR نام.
- supplier_id اختیاری UUID؛ ناشناخته/tenant دیگر: SUPPLIER_NOT_FOUND / 404.
- brand اختیاری، حداکثر ۲۵۵ نویسه، equality دقیق canonical؛ خالی یعنی بدون فیلتر.
- availability اختیاری enum فعلی؛ فیلترها AND هستند.
- limit پیش‌فرض ۵۰، ۱..۱۰۰؛ offset پیش‌فرض صفر، غیرمنفی.
- ترتیب: normalized supplier name، normalized product code، item UUID صعودی.
- پاسخ: items، total، limit، offset، retrieved_at با UTC آگاه.
- Item: item_id، supplier{id,name}، product_code_raw، product_name_raw، brand،
  availability، price_irr، unit، pack_size، version{id,version_number,created_at,approved_at}،
  source{import_id,source_row_number,filename,sheet_name}.
- raw_row، object key، محتوای فایل و actor email در پاسخ نیست.

`GET /api/v1/current-prices/brands`: q حداکثر ۱۲۰، supplier_id اختیاری،
limit پیش‌فرض ۲۰ (۱..۱۰۰)، offset غیرمنفی؛ فقط برندهای distinct و غیرخالی currentهای
مجاز، به ترتیب canonical. پاسخ items رشته‌ای، total، limit، offset.
q این مسیر جست‌وجوی گزینه برند است، نه جست‌وجوی کالا.

`GET /api/v1/suppliers/{supplier_id}/price-list-versions/{version_id}/items/{item_id}`:
دریافت مستقیم همان snapshot ردیف در همه وضعیت‌های تاریخی، با scope چهار شناسه؛
ناشناخته یا mismatch: PRICE_LIST_VERSION_NOT_FOUND / 404. داده منبع از metadata DB.

تمام پاسخ‌های این مسیرهای حساس، شامل خطا، `Cache-Control: private, no-store` دارند.
خطای ورودی از قرارداد REQUEST_VALIDATION_ERROR / 422 موجود استفاده می‌کند.

## Normalization و consistency

از normalization دامنه موجود reuse می‌شود: ارقام فارسی/عربی، ي/ی، ك/ک، نیم‌فاصله
و فاصله‌ها؛ code uppercase و بدون فاصله، name casefold. q خالی همه نتایج مجاز را
می‌دهد. صفر ابتدایی و نشانه‌ها حفظ می‌شوند. LIKE با escape صریح، نه wildcard کاربر.
گزینه برند با normalization متن و جست‌وجوی case-insensitive محدود خوانده می‌شود؛
فیلتر انتخاب‌شده equality مقدار canonical برگشتی است و برندها ادغام نمی‌شوند.

هر صفحه در transaction کوتاه REPEATABLE READ READ ONLY خوانده می‌شود؛ count،
eligibility و rows یک snapshot دارند. بین درخواست‌ها مجموعه live است و تضمین
snapshot چندصفحه‌ای ندارد. refresh دستی و refetch هنگام focus داده را تازه می‌کند؛
WebSocket و ادعای realtime نداریم. UI خطای refetch را با داده کش‌شده پنهان نمی‌کند.

## رابط و معماری

route سرور فقط searchParams را به feature می‌دهد؛ پارامترهای اعمال‌شده URL مرجع‌اند.
فرم RHF/Zod، submit صریح/Enter؛ reset فیلتر و offset؛ Back/Forward و refresh پایدار.
Supplier و برند remote/paginated هستند؛ محدود به اولین صفحه نیستند.
component نمایش، hook هماهنگی، model تبدیل خالص و service HTTP/قرارداد است.
API client و query lifecycle موجود reuse می‌شوند. Approval و Supplier update کش جدید
را invalidate می‌کنند؛ session cleanup همه namespaceها را حذف می‌کند.

لینک `?item_id=<uuid>#source-item` در صفحه نسخه، ردیف مشخص را مستقل از offset جدول
دریافت می‌کند. source_row_number با index آرایه یکی نیست. loading، empty، success،
validation، server/refetch error و retry روشن، فارسی RTL و accessible هستند.

## پذیرش و سناریوها

| شناسه | رفتار قابل آزمون |
|---|---|
| CPS-01 | فقط pointer جاری APPROVED و Supplier فعال |
| CPS-02 | V1 current؛ V2 rejected و V3 ready، همچنان قیمت V1 |
| CPS-03 | Approval V3: حذف قبلی، اضافه جدید، حفظ Supplier دیگر و تاریخچه |
| CPS-04 | کد مشترک دو Supplier و normalization ارقام/حروف/نشانه‌ها |
| CPS-05 | filter AND، query OR، pagination، ترتیب، empty، validation |
| CPS-06 | OWNER/OPERATOR، 401 و tenant isolation نتایج/count/برند/source |
| CPS-07 | ردیف منبع خارج صفحه اول و header/row gap صحیح |
| CPS-08 | GET بدون mutation و snapshot سازگار هنگام Approval هم‌زمان |
| CPS-09 | inactive/active، current ناموجود و pointer ناسازگار |
| CPS-10 | URL، ارسال فرم، page reset، error/retry و escaping |
| CPS-11 | AbortSignal، keys، invalidation و پاک‌سازی نشست |
| CPS-12 | index/migration و benchmark حداقل ۱۰هزار current item |

Given V1 جاری و V2 ردشده و V3 آماده، When جست‌وجوی ۰۰۰۱، Then قیمت V1 و دو نتیجه
مستقل در صورت وجود کد در Supplier دوم. When تأیید V3 از API عادی، Then در درخواست
بعد قیمت و بسته V3 و کالاهای همان snapshot نمایش داده می‌شوند.

## کارایی و تکمیل

benchmark ایزوله: حداقل سه Supplier و ۱۰هزار current item همراه تاریخچه و tenant دوم،
۵ warmup و ۳۰ تکرار؛ p50/p95، حجم پاسخ، query count و EXPLAIN ANALYZE BUFFERS ثبت شود.
هدف اولیه p95 صفحه ۵۰تایی ≤۵۰۰ms در محیط ثبت‌شده است، نه SLA production.
زمان در CI assertion شکننده ندارد. migration فقط افزایشی؛ canonical snapshot تغییر نمی‌کند.
نتیجه واقعی QA و نگاشت AC→test در گزارش پایان ثبت می‌شود.
