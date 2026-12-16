"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MiniButton } from "@/components/jobs/kit";

/** A small in-app confirmation for destructive actions that are not forms. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogTitle className="text-lg">{title}</DialogTitle>
        <DialogDescription className="text-fg-2">{description}</DialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <MiniButton tone="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </MiniButton>
          <MiniButton
            disabled={busy}
            className="bg-[#b4233c] text-white hover:bg-[#9c1d33] hover:text-white"
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                onOpenChange(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </MiniButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
