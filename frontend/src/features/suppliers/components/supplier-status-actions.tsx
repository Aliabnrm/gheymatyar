import { WorkspaceDialog } from "@/components/shared/workspace-dialog";
import { Button } from "@/components/ui/button";
import type { useSupplierEditor } from "../hooks/use-supplier-editor";
type StatusEditor = Pick<
  ReturnType<typeof useSupplierEditor>,
  "status" | "pending" | "confirmDeactivate" | "setConfirmDeactivate" | "changeStatus"
>;
export function SupplierStatusActions({
  isActive,
  isOwner,
  editor,
}: {
  isActive: boolean;
  isOwner: boolean;
  editor: StatusEditor;
}) {
  const { confirmDeactivate, setConfirmDeactivate, changeStatus } = editor;
  if (!isOwner)
    return <p className="text-muted-foreground">دسترسی شما برای مشاهده این اطلاعات است.</p>;
  if (!isActive)
    return (
      <Button type="button" disabled={editor.pending} onClick={() => void changeStatus()}>
        فعال‌کردن دوباره
      </Button>
    );
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        onClick={() => setConfirmDeactivate(true)}
      >
        غیرفعال‌کردن
      </Button>
      {confirmDeactivate && (
        <WorkspaceDialog
          title="غیرفعال‌کردن تأمین‌کننده"
          onClose={() => setConfirmDeactivate(false)}
          dismissible={!editor.pending}
        >
          <p className="mb-4">
            تاریخچه این تأمین‌کننده حفظ می‌شود. بارگذاری فایل جدید تا فعال‌سازی دوباره بسته خواهد
            بود.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="destructive"
              disabled={editor.pending}
              onClick={() => void changeStatus()}
            >
              تأیید غیرفعال‌سازی
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={editor.pending}
              onClick={() => setConfirmDeactivate(false)}
            >
              انصراف
            </Button>
          </div>
          {editor.status.error && <p role="alert">{editor.status.error.message}</p>}
        </WorkspaceDialog>
      )}
    </div>
  );
}
