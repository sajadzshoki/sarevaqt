import * as ToastPrimitive from "@radix-ui/react-toast";
import { IconCheck, IconInfoCircle, IconX } from "@tabler/icons-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

export type ToastTone = "success" | "info" | "danger";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** Milliseconds before automatic dismissal. */
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

interface ToastProps extends ToastInput {
  onClose: () => void;
}

/** One toast row; normally rendered by ToastProvider. */
export function Toast({ title, description, tone = "info", action, duration = 5000, onClose }: ToastProps) {
  const ToastIcon = tone === "success" ? IconCheck : IconInfoCircle;

  return (
    <ToastPrimitive.Root
      data-tone={tone}
      duration={duration}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="ui-toast"
    >
      <ToastIcon className={cn("ui-toast-accent icon-md mt-0.5 shrink-0")} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <ToastPrimitive.Title className="ui-toast-accent text-body font-bold">
          {title}
        </ToastPrimitive.Title>
        {description ? (
          <ToastPrimitive.Description className="mt-1 text-small text-text-muted">
            {description}
          </ToastPrimitive.Description>
        ) : null}
        {action ? (
          <ToastPrimitive.Action asChild altText={action.label}>
            <button
              type="button"
              onClick={action.onClick}
              className="pressable mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-gradient-button-soft px-4 text-small font-bold text-on-soft"
            >
              {action.label}
            </button>
          </ToastPrimitive.Action>
        ) : null}
      </div>
      <ToastPrimitive.Close asChild>
        <button
          type="button"
          aria-label={t("ui.close")}
          className="pressable flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted"
        >
          <IconX className="icon-md" aria-hidden="true" />
        </button>
      </ToastPrimitive.Close>
    </ToastPrimitive.Root>
  );
}

/** Provides a small toast queue for a tree; the viewport is fixed to the app column. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback((input: ToastInput) => {
    nextId.current += 1;
    const item: ToastItem = { ...input, id: nextId.current };
    setItems((current) => [...current, item]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastPrimitive.Provider swipeDirection="right">
      <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
      {items.map((item) => (
        <Toast
          key={item.id}
          title={item.title}
          description={item.description}
          tone={item.tone}
          action={item.action}
          duration={item.duration}
          onClose={() => dismiss(item.id)}
        />
      ))}
      <ToastPrimitive.Viewport className="ui-toast-viewport" />
    </ToastPrimitive.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
