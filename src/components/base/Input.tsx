import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

const nonTextTypes = new Set(["checkbox", "radio", "file", "hidden", "submit", "button", "reset", "range", "color"]);

/** Token-styled text field with an accessible label and inline validation. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, helperText, error, className, placeholder: placeholderProp, type = "text", ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const placeholder = placeholderProp?.trim() || (label.trim() ? `${label}…` : t("ui.input.placeholder"));

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-small text-text-muted">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? descriptionId : undefined}
        className={cn("ui-field w-full", className)}
        type={type}
        placeholder={nonTextTypes.has(type) ? undefined : placeholder}
        {...rest}
      />
      {error || helperText ? (
        <p
          id={descriptionId}
          className={cn("text-small", error ? "text-danger" : "text-text-muted")}
        >
          {error ?? helperText}
        </p>
      ) : null}
    </div>
  );
});
