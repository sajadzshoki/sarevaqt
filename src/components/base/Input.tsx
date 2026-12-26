import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

const nonTextTypes = new Set(["checkbox", "radio", "file", "hidden", "submit", "button", "reset", "range", "color"]);

// Placeholders are examples, never a second copy of the visible field label.
// Explicit placeholders on individual screens still take precedence.
const labelExamples: Record<string, string> = {
  [t("manage.panel.name")]: t("inputExamples.businessName"),
  [t("manage.panel.category")]: t("inputExamples.category"),
  [t("manage.panel.address")]: t("inputExamples.address"),
  [t("manage.panel.phone")]: t("inputExamples.phone"),
  [t("manage.panel.staffName")]: t("inputExamples.staffName"),
  [t("manage.panel.staffPhone")]: t("inputExamples.mobile"),
  [t("manage.panel.customerName")]: t("inputExamples.customerName"),
  [t("manage.panel.customerPhone")]: t("inputExamples.mobile"),
  [t("manage.panel.serviceName")]: t("inputExamples.serviceName"),
  [t("manage.panel.duration")]: t("inputExamples.duration"),
  [t("manage.panel.price")]: t("inputExamples.price"),
  [t("manage.panel.horizon")]: t("inputExamples.horizon"),
  [t("manage.panel.commissionRate")]: t("inputExamples.percent"),
  [t("manage.panel.depositValue")]: t("inputExamples.deposit"),
  [t("profile.editName")]: t("inputExamples.personName"),
  [t("profile.location.fullNameLabel")]: t("inputExamples.personName"),
  [t("profile.settings.currentPasswordLabel")]: t("inputExamples.password"),
  [t("profile.settings.newPasswordLabel")]: t("inputExamples.newPassword"),
  [t("profile.settings.confirmPasswordLabel")]: t("inputExamples.password"),
  [t("admin.common.name")]: t("inputExamples.name"),
  [t("admin.users.phone")]: t("inputExamples.mobile"),
  [t("admin.bookings.customerName")]: t("inputExamples.customerName"),
  [t("admin.bookings.customerPhone")]: t("inputExamples.mobile"),
  [t("admin.campaigns.formTitle")]: t("inputExamples.campaign"),
  [t("admin.packages.formTitle")]: t("inputExamples.package"),
  [t("frontend.settlement.bankReference")]: t("inputExamples.reference"),
  [t("frontend.settlement.note")]: t("inputExamples.settlementNote"),
  [t("devUi.sheetField")]: t("inputExamples.personName"),
};

/** Token-styled text field with an accessible label and inline validation. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, helperText, error, className, placeholder: placeholderProp, type = "text", ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const placeholder = placeholderProp?.trim() || labelExamples[label] || t("ui.input.placeholder");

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
