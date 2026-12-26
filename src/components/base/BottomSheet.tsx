import * as DialogPrimitive from "@radix-ui/react-dialog";
import { IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { IconButton } from "@/components/base/IconButton";
import { t } from "@/i18n";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Full-screen booking/filter presentation with an optional fixed footer. */
  fullScreen?: boolean;
  footer?: ReactNode;
}

/** Modal sheet; slides up and fades its backdrop using token motion. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  fullScreen = false,
  footer,
}: BottomSheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="ui-overlay" />
        <DialogPrimitive.Content className={fullScreen ? "ui-fullscreen-sheet" : "ui-sheet-content"}>
          {!fullScreen ? (
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-2" aria-hidden="true" />
          ) : null}
          <div className={fullScreen ? "flex shrink-0 items-start justify-between gap-3 px-4 pb-3 pt-safe" : "flex items-start justify-between gap-3"}>
            <div className="flex flex-col gap-1">
              <DialogPrimitive.Title className="text-section text-text">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-small text-text-muted">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close asChild>
              <IconButton label={t("ui.close")} size="sm">
                <IconX className="icon-md" aria-hidden="true" />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          <div className={fullScreen ? "flex min-h-0 flex-1 flex-col" : undefined}>
            <div className={fullScreen ? "min-h-0 flex-1 overflow-y-auto px-4 py-4" : "mt-4"}>
              {children}
            </div>
            {footer ? (
              <div
                data-sheet-footer
                className="shrink-0 border-t border-border bg-glass px-4 pt-3"
                style={{ paddingBottom: "calc(0.75rem + var(--safe-bottom))" }}
              >
                {footer}
              </div>
            ) : null}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
