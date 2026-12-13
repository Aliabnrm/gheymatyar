"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentAccountQuery } from "@/services/auth";

import { SupplierPageHeader } from "./supplier-page-header";
import { CreateSupplierForm } from "./create-supplier-form";

export function CreateSupplierPage() {
  const account = useCurrentAccountQuery();

  return (
    <main className="workspace-page grid gap-6">
      <SupplierPageHeader
        title="تأمین‌کننده جدید"
        description="فایل‌ها و نسخه‌های قیمت با این نام در تاریخچه سازمان ثبت می‌شوند."
        action={
          <Button asChild variant="outline">
            <Link href="/suppliers">
              <ArrowRight aria-hidden="true" /> بازگشت به فهرست
            </Link>
          </Button>
        }
      />
      {account.data?.membership.role === "OWNER" ? (
        <Card>
          <CardContent className="py-6">
            <CreateSupplierForm />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            فقط مالک سازمان می‌تواند تأمین‌کننده جدید ثبت کند.
          </CardContent>
        </Card>
      )}
    </main>
  );
}
