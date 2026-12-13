# نگاشت طرح قیمت‌یار به کد

مبنای بررسی، شاخه main در 504ba1c و نسخه قیمت‌یار در فایل Make است. این سند نگاشت پیاده‌سازی روی شاخه codex/frontend-redesign است. برای ترتیب تحویل و آزمون‌ها [برنامه اجرا](./FRONTEND_REDESIGN_PLAN.md) را بخوانید.

## شناسایی مرجع بصری

در فایل Make با نام invoice-flow، ورودی src/main.tsx مؤلفه src/Gheymatyar.tsx را اجرا می‌کند. منابع مرجع دیگر src/index.css و GHEYMATYAR-DESIGN.md هستند. src/App.tsx مربوط به نمونه قدیمی Taskloom است. یک صفحه Design با node-id مستقل برای هر نما در ممیزی تأیید نشد. شناسه‌های جدول زیر کلید دقیق page یا modal در سورس فعال‌اند. screenshot تب کروم و سورس Make مبنای ممیزی بودند. قبل از هر فاز، از همان نمای فعال در عرض محتوای پیش‌نمایش، مرجع تازه بگیرید. [فایل Figma Make](https://www.figma.com/make/hTLRfTAiDwjU09prf5JFSM/invoice-flow)

## ماتریس نما، مسیر و قرارداد

پیشوند همه APIها /api/v1 است. در این جدول S یعنی /suppliers/{supplier_id}، I یعنی S/imports/{import_id} و V یعنی S/price-list-versions/{version_id}. در ستون مسیر، :s و :i و :v شناسه‌های عمومی هستند. فایل‌های نام‌برده در frontend/src/features و frontend/src/services قرار دارند. ستون وضعیت، بخش آماده، تغییر لازم و مانع قرارداد را مشخص می‌کند.

| نمای Make | مقصد یا مسیر موجود | فایل/اجزای اصلی | داده، تعامل و مجوز | وضعیت تصمیم |
|---|---|---|---|---|
| overview | /overview | ProtectedAppShell، OverviewPage، WorkspaceRecords | GET /workspace/overview و GET /suppliers با limit=4؛ چهار شمارنده و لینک به مجموعه متناظر | پیاده شد. فعالیت، آخرین ورود فایل‌ها است. فهرست تأمین‌کنندگان فعال بر اساس نام مرتب می‌شود |
| suppliers، modal=supplier | /suppliers و /suppliers/new | SuppliersListPage، CreateSupplierForm، SupplierNameForm | GET /suppliers با q/status/limit/offset، POST برای مالک. دکمه افزودن دیالوگ باز می‌کند؛ لینک مستقیم هم در دسترس است | جست‌وجوی نام روی کل سازمان و پیش از صفحه‌بندی است. جدول زمان ثبت را دارد. تاریخ آخرین تأیید و تعداد فایل به ازای هر تأمین‌کننده در پاسخ فهرست موجود نیست |
| supplier، modal=toggle | /suppliers/:s | SupplierDetailsPage، SupplierStatusActions، CurrentVersionCard، ImportHistory، VersionHistory | GET/PATCH S؛ تغییر نام یا فعال/غیرفعال فقط مالک؛ هر دو نقش تاریخچه و نسخه جاری را می‌بینند. تاریخچه با غیرفعال‌سازی باقی می‌ماند | موجود؛ دسته‌بندی تاریخچه فایل و نسخه حفظ شود. بارگذاری از صفحه تأمین‌کننده غیرفعال به تأمین‌کننده دیگری منتقل نشود |
| lists | /price-lists | RecordsPage، WorkspaceRecords | GET /workspace/records با view، offset و limit. هر ردیف یک اجرای ورود و نسخه حاصل از آن را نشان می‌دهد | کلیک، نسخه یا اجرای ورود متناظر را باز می‌کند. وضعیت استخراج ناموفق از پیش‌نویس و تصمیم مالک جداست |
| compare | /review-queue | RecordsPage، WorkspaceRecords | GET /workspace/records با view=queue؛ آخرین نسخه آماده تصمیم هر تأمین‌کننده فعال | صف برای هر دو نقش قابل خواندن است. مقایسه مستقل دو فایل از / در دسترس است |
| upload | /suppliers/:s/imports/new | ImportUploadPage، ImportUploadForm | GET S، POST S/imports؛ OWNER/OPERATOR برای تأمین‌کننده فعال. فایل XLSX، خطای تکرار با شناسه اجرای قبلی، شکست اعتبارسنجی/ذخیره‌سازی، pending | اتصال موجود؛ drop و انتخاب دستی به همان اعتبارسنجی و mutation متصل شوند. ورودی سراسری کاربر را به انتخاب صریح تأمین‌کننده هدایت کند |
| mapping | /suppliers/:s/imports/:i | ColumnMappingPanel، ColumnMappingEditor، MappingTemplatePanel | GET I/mapping، POST I/rerun، GET/POST S/mapping-template. برگه، ردیف عنوان، ستون‌های واقعی و خطاهای هر ردیف نمایش داده شوند | ویرایش روی همان فایل خصوصی، اجرای جدید می‌سازد. ذخیره/جایگزینی الگو اقدام مجزاست |
| import | /suppliers/:s/imports/:i | ImportDetailsPage، BlockingImportError، ExtractedRowsTable، ImportChangeReview | GET I، I/rows، I/comparison؛ DRAFT معتبر با بررسی انسانی و POST I/version به snapshot می‌رسد؛ FAILED خطا و مسیر اصلاح دارد | قابل اجرا. وضعیت Import و تصمیم Version در یک Badge ادغام نشوند |
| review، modal=row | /suppliers/:s/price-list-versions/:v | VersionDetailsPage، HistoricalVersionChanges، CurrentPriceImpactSection، PriceListChangeTable | GET V، V/items، V/changes، V/current-impact. منبع ردیف سابق و جدید از دو سمت تغییر و نسخه صحیح؛ فیلترها و offset مستقل | داده گزارش موجود. کشو جدید. جست‌وجو/مرتب‌سازی روی کل گزارش نیازمند قرارداد است |
| review، modal=approve/reject | همان مسیر نسخه | VersionApprovalPanel، VersionRejectionForm، VersionAuditTimeline | POST V/approve یا V/reject و GET V/audit-events. فقط OWNER؛ تاریخچه بعد از تصمیم خواندنی، دلیل رد اجباری. تأیید با مبنای دیده‌شده | تغییر سطح نمایش به dialog؛ وضعیت تأیید، خطا و تعارض 409 به hook موجود واگذار شود |
| search | مسیر عملیاتی فعلی ندارد | CurrentPriceSearchPage مشروط | کد رشته یا نام، فیلتر تأمین‌کننده، قیمت صحیح IRR، واحد/بسته، آخرین موجودی گزارش‌شده، رسیدن به نسخه، ردیف و زمان تأیید داخلی. کد مشترک دو تأمین‌کننده دو نتیجه می‌دهد | GET S/price-list-versions/current فقط یک تأمین‌کننده را می‌خواند. تا وجود API جست‌وجوی سازمانی، پیاده‌سازی این نما متوقف است. تاریخ اعتبار اعلام‌نشده روشن بماند |
| account | /account | AccountPage، AccountMenu | GET /auth/me و POST /auth/logout | نقش و سازمان از عضویت واقعی خوانده می‌شوند. خروج از سربرگ قابل دسترسی است |
| login | /login و /register | AuthPageShell، LoginForm، RegisterForm، PublicAuthGate | POST /auth/login و /auth/register مطابق سیاست محیط؛ redirect و خطای نشست حفظ شود | ظاهر قابل تطبیق. ثبت‌نام و مقایسه فوری فریم مستقیم در نمونه جدید ندارند؛ رفتار مخزن و الگوی بصری مجاور مراجع آن‌ها هستند |

## قرارداد اجزا

نام props بر اساس رابط TypeScript است. برای اجزای موجود، props ورودی مهم آمده‌اند و تعریف type در فایل فعلی مرجع نهایی است. query/mutation و state فرم در تمام فرزندان بصری تکرار نمی‌شود.

### اجزای مشترک و جدید

| جزء و مسئولیت | props اصلی | گونه و حالت‌های لازم | دامنه استفاده و وابستگی | مرجع Make |
|---|---|---|---|---|
| WorkspaceNavigation، لینک‌ها و مکان فعلی | pathname، organization، onNavigate اختیاری | باز/جمع/فعال، focus، کشوی موبایل | مشترک در پوسته، next/link و آیکون Lucide | aside/nav |
| WorkspaceDialog، دیالوگ و بازگرداندن focus | title، children، onClose، placement، dismissible | center یا start، Escape، focus trap، قفل بستن هنگام ارسال | مشترک، dialog بومی مرورگر؛ والد با mount آن را باز می‌کند | modal=supplier/toggle/approve/reject/row و ناوبری موبایل |
| SupplierPageHeader، عنوان و عمل اختیاری | title، description، action | با/بدون اقدام، چیدمان منعطف | در صفحات تأمین‌کننده، بدون hook | suppliers، supplier |
| SourceRowDrawer، شواهد هر سمت تغییر | item، sources با آدرس previous/current، onClose | افزودن، حذف، دو سمت، چند نوع تغییر | PriceListChangeTable، WorkspaceDialog، ChangeFieldDetails و PackUnitValue؛ روی نسخه هدف لینک مستقیم ورود فایل دارد | review / modal=row |
| AccountPage، نمایش عضویت و خروج | ورودی route ندارد؛ context از useCurrentAccountQuery؛ AccountMenu با account | بارگذاری نشست، خطا، عضو واردشده، خروج درحال‌ارسال/ناموفق | مختص auth؛ ProtectedAppShell، فرم و mutation خروج موجود | account |
| OverviewPage، جمع آمار و ورودی فایل | بدون props، useOverview و useSuppliersQuery | بارگذاری، صفر، پاسخ، خطا، retry | صفحه داشبورد، کارت آماری محلی | overview |
| RecordsPage، صف و تاریخچه | view، offset در state محلی، useWorkspaceRecords | صف، همه، رد، تأیید، خطا، خالی، صفحه بعد و قبل | مشترک بین دو مسیر، Table و PaginationControls | compare و lists |
| WorkspaceRecords، نمایش فایل و تصمیم | rows، empty، action اختیاری | فهرست یا خالی، Import یا Version | داشبورد و RecordsPage، Table و نشان‌های دامنه | overview/compare/lists |
| CurrentPriceSearchPage، جست‌وجوی قیمت عملیاتی | query، supplier و offset از URL؛ ورودی hook پس از تأیید schema | قبل از جست‌وجو، pending، بی‌نتیجه، خطا، نتیجه، اعتبار نامعلوم | مشروط به API؛ Input، Table، PaginationControls، formatIrr، next/link. نتیجه در محدوده عضویت جاری | search |

### اجزای موجود و مرز تغییر

| اجزا و مسئولیت | ورودی‌های اصلی | گونه و حالت‌ها | استفاده و وابستگی | مرجع Make |
|---|---|---|---|---|
| Button، Input، Field، Label؛ عمل و ورودی | props بومی؛ Button با variant/size/asChild؛ فیلد دارای id، توضیح و خطا | primary/outline/ghost/destructive/link، focus-visible، invalid، disabled، pending از caller | مشترک؛ حفظ CVA/Radix Slot و ControlledInputField/AsyncButtonContent | Btn/input در کل طرح |
| Card، Badge، Alert، Skeleton، Table؛ ساختار نمایش | children، className، variant در اجزای مربوط؛ caption و scope از مصرف‌کننده | عادی، منتخب، هشدار، منفی، placeholder، سرستون و overflow داخلی | مشترک؛ badgeهای دامنه مالک متن وضعیت بمانند | panel/Badge/Table و صف، فایل، review |
| PaginationControls؛ پیمایش صفحه | offset، limit، total، onOffsetChange، children | ابتدا/میانه/انتها و disabled | مشترک؛ Button و داده صفحه‌بندی واقعی | lists/review/search؛ قابلیت ضروری محصول افزون بر دمو |
| ProtectedAppShell، AccountMenu، AuthPageShell؛ نشست و پوسته | children؛ account؛ title/description و لینک جایگزین | بررسی نشست، خروج، 401، خطا و تلاش دوباره، role read-only | همه مسیرهای مربوط؛ hookهای auth، cache lifecycle، listener 401 | shell، login، account |
| SuppliersListPage، CreateSupplierPage، SupplierNameForm؛ فهرست و فرم | route؛ initialName، onSubmit، pending و error | فیلتر status، نام تکراری، اعتبارسنجی، ارسال، موفق؛ ایجاد فقط مالک | suppliers؛ hooks و schema نام موجود، Table، Button، Field | suppliers / modal=supplier |
| SupplierDetailsPage، SupplierStatusActions، CurrentVersionCard؛ جزئیات | supplierId؛ داده تأمین‌کننده، نقش و editor؛ supplierId برای جاری | فعال/غیرفعال، بدون جاری، خطای خواندن/نوشتن؛ تأیید تغییر وضعیت | suppliers و versions؛ useSupplierEditor و Queryهای محدود به S | supplier / modal=toggle |
| ImportUploadForm، ColumnMappingPanel، ImportDetailsPage؛ ورود و اصلاح | supplierId/onCompleted؛ supplierId/importId/status؛ شناسه‌های route | انتخاب/drop، تکراری، داده ناقص، DRAFT/FAILED، اجرای تازه، خطای storage/template | imports؛ RHF، Zod، useColumnMappingEditor، mapping/rows services | upload، mapping، import |
| ComparisonWorkspace، ComparisonResults؛ مقایسه فوری | workspace بدون props؛ result/filter/visibleItems/onFilterChange | دو فایل، درحال پردازش، خطا، نتیجه، تغییر انتخاب، فیلتر خالی | مختص مقایسه؛ usePriceListComparison، schema جدا؛ CSS محدوده‌دار | فریم مستقیم ندارد؛ از توکن و جدول review استفاده شود |
| PriceListChangeTable، HistoricalVersionChanges، CurrentPriceImpactSection؛ گزارش | items؛ supplierId/versionId/versionNumber؛ review/historicalBaselineId | filtered/empty، چندبرچسبی، بدون جاری، stale، terminal | versions؛ دو قرارداد مستقل و useCurrentPriceImpactReview؛ انتخاب ردیف اختیاری برای کشو | review / modal=row |
| CreateVersionPanel، VersionApprovalPanel، VersionRejectionForm؛ عمل صریح | context ساخت فعلی؛ VersionApprovalProps؛ decision از useVersionDecision | مالک/اپراتور، checkbox، note اختیاری، دلیل رد، pending، خطا، 409، terminal | versions؛ hookهای ساخت و تصمیم، CSRF و cache invalidation موجود | import و review / modal=approve/reject |
| VersionHistory، ImportHistory، VersionAuditTimeline؛ تاریخچه | supplierId؛ وضعیت فعالیت برای CTA ورود؛ versionId برای Audit | خالی، خطا، بارگذاری، موفق و صفحه‌بندی | تاریخچه محلی و جزئیات؛ services فعلی با scope تأمین‌کننده | supplier، import، review |

## مرجع بصری و تفاوت‌های عمدی

| خاصیت | مقدار استخراج‌شده و مقصد |
|---|---|
| رنگ | متن #172B4D، متن ثانویه #54657B، خط #E4E8EE، بوم #F4F6F8، سطح سفید، primary #126E69، hover اصلی #0E5955، سایدبار #142642. جفت پس‌زمینه/متن انتظار #FFF3DB/#78520E، تأیید #E7F5ED/#226348، شکست یا رد #FBEAEA/#902E37. به توکن semantic موجود یا توکن وضعیت مشترک نگاشت شوند. |
| تایپ و RTL | Vazirmatn محلی، وزن‌های ۴۰۰/۵۰۰/۶۰۰/۷۰۰/۸۰۰، عنوان صفحه ۳۰px، عدد آمار ۲۸px، عنوان پنل ۱۸px، جدول ۱۴px، نشان ۱۲px؛ ارقام جدول tabular. برای نام فایل/کد bdi یا dir مطابق نوع، برای قیمت از formatIrr استفاده شود. |
| ابعاد | سایدبار ۲۴۰/۷۶px، مرز موبایل ۷۶۸px، سربرگ حداقل ۶۴px، محتوا حداکثر ۱۵۰۰px، کنترل اصلی ۴۴px، شعاع پنل/کنترل ۱۲/۸px، فاصله‌های پرتکرار ۴/۸/۱۲/۱۶/۲۰/۲۴/۳۲px. padding سلول افقی/عمودی ۱۶/۱۲px؛ سرستون #F8FAFC. |
| چیدمان و وضعیت | داشبورد دو ستون کارت و از xl چهار ستون؛ پنل‌های اصلی در xl با نسبت ۲٫۶۵ به ۱ و حداقل عرض ستون جانبی ۲۴۰px؛ جدول اسکرول افقی داخلی. دیالوگ shadow-xl، overlay با ink/55، سقف 90vh، کشوی منبع سمت راست با ارتفاع کامل. |
| آیکون و دارایی | SVGهای خطی ۲۴ واحد، stroke برابر ۱٫۶۵ و اندازه رایج ۱۹px. برای هر نقش بصری، شکل و جایگذاری با سورس Make مقایسه شود؛ Lucide در صورت تطابق، و برای علامت اختصاصی دارایی دقیق همان مرجع. فونت محلی موجود حفظ شود. |
| تفاوت عمدی | صفحه ثبت‌نام و مقایسه فوری حفظ شوند؛ کنترل تغییر نقش دمو وارد محصول نشود. نام یکسان فایل دلیل تکراری‌بودن نیست. قیمت‌ها، تاریخ اعتبار، صف، رویداد و row number از fixture به UI عملیاتی راه پیدا نکنند. |
