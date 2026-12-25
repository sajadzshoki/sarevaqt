import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

/** Token-styled text field with an accessible label and inline validation. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, helperText, error, className, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;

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
