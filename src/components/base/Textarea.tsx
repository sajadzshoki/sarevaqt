import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

/** Token-styled multi-line field with an accessible label and inline validation. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { id, label, helperText, error, className, rows = 3, ...rest },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const descriptionId = `${textareaId}-description`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={textareaId} className="text-small text-text-muted">
        {label}
      </label>
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? descriptionId : undefined}
        className={cn("ui-field w-full resize-y py-3", className)}
        {...rest}
      />
      {error || helperText ? (
        <p id={descriptionId} className={cn("text-small", error ? "text-danger" : "text-text-muted")}>
          {error ?? helperText}
        </p>
      ) : null}
    </div>
  );
});
