import { IconSearch } from "@tabler/icons-react";

interface SearchFieldProps {
  placeholder: string;
}

export function SearchField({ placeholder }: SearchFieldProps) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-full border border-border bg-gradient-card px-4 shadow-card focus-within:border-primary">
      <IconSearch className="icon-md text-text" aria-hidden="true" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
      />
    </label>
  );
}
