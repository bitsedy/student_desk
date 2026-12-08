import React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/format";

export interface DialogShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  variant?: "modal" | "drawer" | "fullscreen";
  maxWidthClassName?: string;
  hideHeader?: boolean;
  headerLeading?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Accessible modal, slide-over drawer, and fullscreen viewer wrapper built on @base-ui/react/dialog
 * with backdrop click-outside dismissal, Escape handling, focus management, and smooth ease-out motion.
 */
export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  variant = "modal",
  maxWidthClassName = "max-w-lg",
  hideHeader = false,
  headerLeading,
  className,
  children,
}: DialogShellProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="sgd-dialog-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />

        {variant === "fullscreen" ? (
          <Dialog.Popup
            aria-label={title}
            className={cn(
              "sgd-dialog-popup fixed inset-0 z-50 flex flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)] outline-none",
              className
            )}
          >
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            {description && (
              <Dialog.Description className="sr-only">
                {description}
              </Dialog.Description>
            )}
            {children}
          </Dialog.Popup>
        ) : variant === "drawer" ? (
          <Dialog.Popup
            aria-label={title}
            className={cn(
              "sgd-drawer-popup fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-xs flex-col justify-between border-l border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--text)] shadow-2xl outline-none",
              className
            )}
          >
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            {description && (
              <Dialog.Description className="sr-only">
                {description}
              </Dialog.Description>
            )}
            {children}
          </Dialog.Popup>
        ) : (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <Dialog.Popup
              aria-label={title}
              className={cn(
                "sgd-dialog-popup pointer-events-auto max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--text)] shadow-2xl outline-none sm:rounded-3xl sm:p-6",
                maxWidthClassName,
                className
              )}
            >
              {hideHeader ? (
                <>
                  <Dialog.Title className="sr-only">{title}</Dialog.Title>
                  {description && (
                    <Dialog.Description className="sr-only">
                      {description}
                    </Dialog.Description>
                  )}
                </>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {headerLeading}
                    <div className="min-w-0">
                      <Dialog.Title className="text-lg font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                        {title}
                      </Dialog.Title>
                      {description && (
                        <Dialog.Description className="mt-0.5 text-xs text-[var(--muted)]">
                          {description}
                        </Dialog.Description>
                      )}
                    </div>
                  </div>
                  <Dialog.Close
                    type="button"
                    className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>
              )}

              {children}
            </Dialog.Popup>
          </div>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
