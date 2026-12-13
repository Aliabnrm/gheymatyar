"use client";
import { useRouter } from "next/navigation";
import { WorkspaceDialog } from "@/components/shared/workspace-dialog";
import { useCreateSupplierMutation, type SupplierNameInput } from "@/services/suppliers";
import { SupplierNameForm } from "../forms/supplier-name-form";

export function CreateSupplierForm({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const creation = useCreateSupplierMutation();
  async function create(input: SupplierNameInput): Promise<void> {
    creation.reset();
    try {
      const supplier = await creation.mutateAsync(input);
      onClose?.();
      router.replace(`/suppliers/${supplier.id}`);
    } catch {
      // Mutation state is rendered and focused by SupplierNameForm.
    }
  }

  const form = (
    <SupplierNameForm
      submitLabel="ثبت تأمین‌کننده"
      pendingLabel="در حال ثبت…"
      isPending={creation.isPending}
      error={creation.error}
      onSubmit={create}
    />
  );
  return onClose ? (
    <WorkspaceDialog title="افزودن تأمین‌کننده" onClose={onClose} dismissible={!creation.isPending}>
      {form}
    </WorkspaceDialog>
  ) : (
    form
  );
}
