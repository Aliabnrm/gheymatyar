import { ComparisonWorkspace } from "./comparison-workspace";
import "../comparison.css";
export function PriceListComparisonPage() {
  return (
    <main className="comparison-page workspace-page grid gap-5">
      <header>
        <h1>مقایسه دو فایل</h1>
        <p className="text-sm text-muted-foreground">
          تغییر قیمت، واحد و تعداد بسته را بین دو فایل یک تأمین‌کننده بررسی کنید.
        </p>
      </header>
      <ComparisonWorkspace />
    </main>
  );
}
