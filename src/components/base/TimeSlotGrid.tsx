import { useId } from "react";
import { cn } from "@/utils/cn";

export interface TimeSlot {
  id: string;
  label: string;
  disabled?: boolean;
}

interface TimeSlotGridProps {
  label: string;
  slots: readonly TimeSlot[];
  value: string | null;
  onChange: (id: string) => void;
  helperText?: string;
  error?: string;
  disabled?: boolean;
}

/** Equal time cells with selected, disabled and inline-error states. */
export function TimeSlotGrid({
  label,
  slots,
  value,
  onChange,
  helperText,
  error,
  disabled = false,
}: TimeSlotGridProps) {
  const generatedId = useId();
  const descriptionId = error || helperText ? `${generatedId}-description` : undefined;

  return (
    <fieldset
      aria-describedby={descriptionId}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
      className="flex flex-col gap-2 border-0 p-0"
    >
      <legend className="text-small text-text-muted">{label}</legend>
      <div role="group" aria-label={label} className="grid grid-cols-4 gap-2">
        {slots.map((slot) => {
          const selected = value === slot.id;
          return (
            <button
              key={slot.id}
              type="button"
              aria-pressed={selected}
              disabled={disabled || slot.disabled}
              onClick={() => onChange(slot.id)}
              className={cn(
                "pressable flex min-h-11 items-center justify-center rounded-md border text-small transition-motion",
                disabled || slot.disabled
                  ? "border-border bg-surface-2 text-text-muted opacity-60 shadow-none"
                  : selected
                    ? "border-primary bg-primary font-bold text-on-primary"
                    : "border-border bg-gradient-card text-text shadow-card",
              )}
            >
              {slot.label}
            </button>
          );
        })}
      </div>
      {error || helperText ? (
        <p id={descriptionId} className={cn("text-small", error ? "text-danger" : "text-text-muted")}>
          {error ?? helperText}
        </p>
      ) : null}
    </fieldset>
  );
}
