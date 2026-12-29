import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/base/Input";
import { t } from "@/i18n";
import { isValidReferralCodeFormat, normalizeReferralCode } from "@/lib/referral";
import { referralService } from "@/services";
import { cn } from "@/utils/cn";

interface ReferralCodeFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Optional referral-code input for the login flow (REF-1, D137). Validity is
 * previewed on blur and shown inline; an invalid code is only a hint — the
 * surrounding login buttons are never disabled by it.
 *
 * The field stays collapsed behind a small «کد دعوت دارم» text toggle so it
 * does not clutter the login form; toggling open never focuses the input
 * (the keyboard appears only when the user taps the field), and toggling
 * shut clears the code. A code prefilled from an invite link (?ref=) or the
 * pending code starts expanded so the user sees what will be applied.
 */
export function ReferralCodeField({ value, onChange }: ReferralCodeFieldProps) {
  // The hint is keyed to the exact value it was computed for, so editing the
  // code drops the stale verdict without an effect-driven state reset.
  const [hintState, setHintState] = useState<{ value: string; hint: "valid" | "invalid" } | null>(null);
  const hint = hintState && hintState.value === value ? hintState.hint : "";
  const [expanded, setExpanded] = useState(() => Boolean(value));
  const [focused, setFocused] = useState(false);
  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the field — and the submit button right below it — reachable above
  // the on-screen keyboard: as the visual viewport shrinks while typing,
  // nudge the focused field back into the visible area.
  useEffect(() => {
    if (!focused) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const keepVisible = () => inputRef.current?.scrollIntoView({ block: "nearest" });
    viewport.addEventListener("resize", keepVisible);
    return () => viewport.removeEventListener("resize", keepVisible);
  }, [focused]);

  const toggle = () => {
    if (expanded) onChange("");
    setExpanded((current) => !current);
  };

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
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={toggle}
        className="pressable inline-flex items-center gap-1 self-start text-caption font-bold text-primary"
      >
        {expanded ? t("auth.referralCodeHide") : t("auth.referralCodeToggle")}
        <IconChevronDown
          className={cn("icon-sm transition-motion", expanded && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <div id={panelId} data-open={expanded} inert={!expanded} className="expand-rows">
        <div className="min-h-0 overflow-hidden">
          <Input
            ref={inputRef}
            label={t("auth.referralCodeLabel")}
            placeholder={t("auth.referralCodePlaceholder")}
            value={value}
            onChange={(event) => onChange(normalizeReferralCode(event.target.value).replace(/[^A-Z0-9]/g, "").slice(0, 5))}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              void validate();
            }}
            dir="ltr"
            autoComplete="off"
            helperText={hint === "valid" ? t("referral.codeValidHint") : undefined}
            error={hint === "invalid" ? t("referral.codeInvalidHint") : undefined}
          />
        </div>
      </div>
    </div>
  );
}
