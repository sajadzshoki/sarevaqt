import { IconSearch } from "@tabler/icons-react";
import { t } from "@/i18n";

interface SearchFieldProps {
  placeholder: string;
  value?: string;
  onChange?: (value: string) => void;
  /** Optional submit action; without it the field remains a passive search input. */
  onSubmit?: () => void;
  submitLabel?: string;
}

export function SearchField({ placeholder, value, onChange, onSubmit, submitLabel }: SearchFieldProps) {
  const label = t("home.nav.search");
  const example = placeholder?.trim() || t("ui.search.placeholder");
  return (
    <form
      role="search"
      className="flex min-h-12 items-center gap-3 rounded-full border border-border bg-gradient-card px-4 shadow-card focus-within:border-primary"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {onSubmit ? (
        <button
          type="submit"
          aria-label={submitLabel ?? label}
          className="pressable -ms-2 grid size-9 shrink-0 place-items-center rounded-full text-text"
        >
          <IconSearch className="icon-md" aria-hidden="true" />
        </button>
      ) : <IconSearch className="icon-md text-text" aria-hidden="true" />}
      <input
        type="search"
        aria-label={label}
        placeholder={example}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
      />
    </form>
  );
}
