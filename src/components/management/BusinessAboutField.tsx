import { useId } from "react";
import { t } from "@/i18n";

interface BusinessAboutFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Multi-line business description shared by creation and settings. */
export function BusinessAboutField({ value, onChange }: BusinessAboutFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-small text-text-muted">{t("frontend.business.about")}</label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("frontend.business.aboutPlaceholder")}
        rows={5}
        className="ui-field min-h-28 w-full resize-y leading-6"
      />
    </div>
  );
}
