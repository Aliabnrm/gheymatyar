"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WorkspaceDialog({
  title,
  children,
  onClose,
  placement = "center",
  dismissible = true,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  placement?: "center" | "start";
  dismissible?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-placement={placement}
      className="workspace-dialog"
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="بستن"
          disabled={!dismissible}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </header>
      {children}
    </dialog>
  );
}
