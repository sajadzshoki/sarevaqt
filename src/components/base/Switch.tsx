import { cn } from "@/utils/cn";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** Token-styled switch with an extended touch target and an accessible state. */
export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "pressable relative h-6 w-11 shrink-0 rounded-full p-0.5 after:absolute after:inset-x-0 after:-inset-y-2",
        checked ? "bg-primary" : "bg-surface-2 ring-1 ring-inset ring-primary/20",
      )}
    >
      <span
        className={cn(
          "block size-5 rounded-full bg-on-primary shadow-card transition-motion",
          checked && "-translate-x-5",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
