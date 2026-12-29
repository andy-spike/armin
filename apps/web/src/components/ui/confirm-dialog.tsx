import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export function ConfirmDialog({
  open,
  onClose,
  onExitComplete,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  variant = "primary",
  busy = false,
  disabled = false,
  hideConfirm = false,
  error,
  onConfirm,
  className,
}: {
  open: boolean;
  onClose: () => void;
  onExitComplete?: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "primary" | "destructive";
  busy?: boolean;
  disabled?: boolean;
  hideConfirm?: boolean;
  error?: string | null;
  onConfirm: () => void;
  className?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      onExitComplete={onExitComplete}
      title={title}
      description={description}
      className={className}
      footer={
        <div className="flex flex-col gap-3">
          {error && (
            <p role="alert" className="text-[0.875rem] text-again">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" data-testid="dialog-cancel" onClick={onClose}>
              {cancelLabel}
            </Button>
            {!hideConfirm && (
              <Button
                variant={variant}
                busy={busy}
                disabled={disabled}
                data-testid="dialog-confirm"
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            )}
          </div>
        </div>
      }
    >
      {children}
    </Dialog>
  );
}

export function FormDialog({
  open,
  onClose,
  onExitComplete,
  title,
  description,
  children,
  submitLabel,
  cancelLabel = "Cancel",
  submitDisabled = false,
  busy = false,
  error,
  onSubmit,
  className,
}: {
  open: boolean;
  onClose: () => void;
  onExitComplete?: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  submitLabel: string;
  cancelLabel?: string;
  submitDisabled?: boolean;
  busy?: boolean;
  error?: string | null;
  onSubmit: () => void;
  className?: string;
}) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!submitDisabled && !busy) onSubmit();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onExitComplete={onExitComplete}
      title={title}
      description={description}
      className={className}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {children}
        {error && (
          <p role="alert" className="text-[0.875rem] text-again">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" data-testid="dialog-cancel" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button type="submit" disabled={submitDisabled} busy={busy} data-testid="dialog-submit">
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
