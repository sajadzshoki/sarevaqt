import { useState } from "react";
import { Input } from "@/components/base/Input";
import { t } from "@/i18n";
import { isValidReferralCodeFormat, normalizeReferralCode } from "@/lib/referral";
import { referralService } from "@/services";

interface ReferralCodeFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Optional referral-code input for the login flow (REF-1, D137). Validity is
 * previewed on blur and shown inline; an invalid code is only a hint — the
 * surrounding login buttons are never disabled by it.
 */
export function ReferralCodeField({ value, onChange }: ReferralCodeFieldProps) {
  // The hint is keyed to the exact value it was computed for, so editing the
  // code drops the stale verdict without an effect-driven state reset.
  const [hintState, setHintState] = useState<{ value: string; hint: "valid" | "invalid" } | null>(null);
  const hint = hintState && hintState.value === value ? hintState.hint : "";

  const validate = async () => {
    if (!value.trim()) {
      setHintState(null);
      return;
    }
    if (!isValidReferralCodeFormat(value)) {
      setHintState({ value, hint: "invalid" });
      return;
    }
    try {
      const preview = await Promise.resolve(referralService.previewCode(value));
      setHintState({ value, hint: preview.valid ? "valid" : "invalid" });
    } catch {
      setHintState(null);
    }
  };

  return (
    <Input
      label={t("auth.referralCodeLabel")}
      placeholder={t("auth.referralCodePlaceholder")}
      value={value}
      onChange={(event) => onChange(normalizeReferralCode(event.target.value).replace(/[^A-Z0-9]/g, "").slice(0, 5))}
      onBlur={() => void validate()}
      dir="ltr"
      autoComplete="off"
      helperText={hint === "valid" ? t("referral.codeValidHint") : undefined}
      error={hint === "invalid" ? t("referral.codeInvalidHint") : undefined}
    />
  );
}
