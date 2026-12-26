import { IconShieldCheck } from "@tabler/icons-react";
import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { normalizePhone } from "@/lib/phone";
import { formatDigits } from "@/lib/format";
import { cn } from "@/utils/cn";

interface OtpCodeInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  label: string;
}

const normalize = (value: string) => normalizePhone(value).replace(/\D/g, "");
const boxes = (value: string[]) => Array.from({ length: 4 }, (_, index) => value[index] ?? "");

/** Four independent digit fields plus native SMS and web OTP auto-fill. */
export function OtpCodeInput({ value, onChange, disabled, autoFocus, invalid, label }: OtpCodeInputProps) {
  const digits = boxes(value);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (index: number) => inputs.current[Math.max(0, Math.min(index, 3))]?.focus();

  const distribute = (raw: string, start = 0, replaceAll = false) => {
    const characters = normalize(raw).slice(0, 4).split("");
    const next = replaceAll ? ["", "", "", ""] : [...digits];
    const offsetStart = replaceAll ? 0 : start;
    characters.forEach((character, offset) => {
      const index = offsetStart + offset;
      if (index < 4) next[index] = character;
    });
    onChange(next);
    const last = Math.min(offsetStart + characters.length, 3);
    focus(last);
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const raw = event.clipboardData.getData("text");
    if (!normalize(raw)) return;
    event.preventDefault();
    const index = inputs.current.indexOf(event.target as HTMLInputElement);
    distribute(raw, Math.max(0, index), normalize(raw).length >= 4);
  };

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 flex items-center gap-2 text-small font-bold text-text">
        <IconShieldCheck className="icon-md text-primary" aria-hidden="true" />
        {label}
      </legend>
      <div className="grid grid-cols-4 gap-2" dir="ltr">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => { inputs.current[index] = element; }}
            className={cn("ui-field h-14 min-w-0 px-0 text-center text-figure tabular-nums placeholder:text-small placeholder:text-text-muted/50", invalid && "border-danger")}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`${label} ${formatDigits(index + 1)}`}
            placeholder="0"
            maxLength={index === 0 ? 4 : 1}
            value={digit}
            autoFocus={autoFocus && index === 0}
            onChange={(event) => {
              const raw = event.target.value;
              if (!raw) {
                const next = [...digits];
                next[index] = "";
                onChange(next);
              } else if (normalize(raw).length > 1) {
                distribute(raw, 0, true);
              } else {
                const next = [...digits];
                next[index] = normalize(raw).slice(-1);
                onChange(next);
                focus(index + 1);
              }
            }}
            onPaste={onPaste}
            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
              if (event.key === "Backspace") {
                event.preventDefault();
                const next = [...digits];
                if (next[index]) next[index] = "";
                else if (index > 0) next[index - 1] = "";
                onChange(next);
                if (!next[index] && index > 0) focus(index - 1);
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                focus(index - 1);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                focus(index + 1);
              } else if (event.key === "Delete") {
                const next = [...digits];
                next[index] = "";
                onChange(next);
              }
            }}
            onFocus={(event) => event.target.select()}
          />
        ))}
      </div>
    </fieldset>
  );
}
