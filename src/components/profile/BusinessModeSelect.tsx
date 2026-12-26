import { Select, type SelectOption } from "@/components/base/Select";
import { t } from "@/i18n";
import type { BusinessMode } from "@/types/models";

const options: SelectOption[] = [
  { value: "booking", label: t("businessMode.booking") },
  { value: "showcase", label: t("businessMode.showcase") },
];

interface BusinessModeSelectProps {
  value: BusinessMode;
  onChange: (mode: BusinessMode) => void;
  disabled?: boolean;
}

/** Shared mode choice for onboarding and the new business settings screen. */
export function BusinessModeSelect({ value, onChange, disabled = false }: BusinessModeSelectProps) {
  return (
    <Select
      label={t("businessMode.label")}
      options={options}
      value={value}
      onChange={(next) => onChange(next as BusinessMode)}
      helperText={t(value === "booking" ? "businessMode.bookingHint" : "businessMode.showcaseHint")}
      disabled={disabled}
    />
  );
}
