import * as Popover from "@radix-ui/react-popover";
import { IconCheck, IconChevronDown, IconSearch } from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface SelectProps {
  label: string;
  options: readonly SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
  /** Optional layer/theme class for portaled content inside a modal shell. */
  contentClassName?: string;
  leading?: ReactNode;
}

/** Searchable combobox built on Radix Popover with a token-styled listbox. */
export function Select({
  label,
  options,
  value,
  onChange,
  placeholder = t("ui.select.placeholder"),
  searchPlaceholder = t("ui.select.search"),
  helperText,
  error,
  disabled = false,
  name,
  className,
  contentClassName,
  leading,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [keyboard, setKeyboard] = useState({ inset: 0, height: 0 });
  const generatedId = useId();
  const triggerId = `${generatedId}-trigger`;
  const listboxId = `${generatedId}-listbox`;
  const descriptionId = `${generatedId}-description`;
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return options;
    return options.filter((option) =>
      `${option.label} ${option.description ?? ""}`.toLocaleLowerCase().includes(needle),
    );
  }, [options, query]);

  const choose = (option: SelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setQuery("");
    setOpen(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setKeyboard({ inset: 0, height: 0 });
    }
  };

  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
      const height = Math.round(viewport.height);
      setKeyboard((current) =>
        current.inset === inset && current.height === height ? current : { inset, height },
      );
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [open]);

  // Browser chrome shifts the visual viewport by a few dozen px; a real
  // on-screen keyboard is far taller, so smaller deltas are not a keyboard.
  const keyboardInset = keyboard.inset >= 100 ? keyboard.inset : 0;

  const focusOption = (direction: 1 | -1 | "first" | "last") => {
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)') ?? [],
    );
    if (buttons.length === 0) return;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex =
      direction === "first"
        ? 0
        : direction === "last"
          ? buttons.length - 1
          : (Math.max(current, 0) + direction + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(event.key === "ArrowDown" ? "first" : "last");
    }
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Option buttons handle their own arrows; only react when the panel
    // itself (not a child option) has focus.
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowDown" || event.key === "Home") {
      event.preventDefault();
      focusOption("first");
    } else if (event.key === "ArrowUp" || event.key === "End") {
      event.preventDefault();
      focusOption("last");
    }
  };

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusOption(event.key === "Home" ? "first" : "last");
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={triggerId} className="text-small text-text-muted">
        {label}
      </label>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
      <Popover.Root open={open} onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <button
            id={triggerId}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listboxId : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helperText ? descriptionId : undefined}
            className={cn(
              "ui-field flex w-full items-center justify-between gap-2 text-start",
              className,
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {leading}
              <span className={cn("truncate", !selected && "text-text-muted")}>
                {selected?.label ?? placeholder}
              </span>
            </span>
            <IconChevronDown className="icon-sm shrink-0 text-text-muted" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className={cn("ui-popover-content p-2", contentClassName)}
            align="start"
            sideOffset={4}
            style={
              keyboardInset > 0
                ? {
                    maxHeight: `${Math.max(keyboard.height - 96, 160)}px`,
                    transform: `translateY(-${keyboardInset}px)`,
                  }
                : undefined
            }
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              // Touch: focusing the search input would pop the keyboard over
              // the list, so land on the listbox panel instead (screen
              // readers and arrow keys still work from there). The keyboard
              // opens only when the user taps the search field. Desktop
              // keeps the immediate search focus.
              if (window.matchMedia("(pointer: coarse)").matches) {
                listRef.current?.focus({ preventScroll: true });
              } else {
                searchRef.current?.focus();
              }
            }}
          >
            <div className="relative mb-2">
              <IconSearch
                className="icon-sm pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder?.trim() || t("ui.select.search")}
                aria-label={searchPlaceholder?.trim() || t("ui.select.search")}
                className="ui-field w-full ps-9 text-small"
              />
            </div>
            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label={label}
              tabIndex={-1}
              onKeyDown={handleListKeyDown}
              className="flex flex-col gap-1"
            >
              {filtered.length > 0 ? (
                filtered.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={option.value === value}
                    disabled={option.disabled}
                    onClick={() => choose(option)}
                    onKeyDown={handleOptionKeyDown}
                    className={cn(
                      "pressable flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-start text-small",
                      option.disabled
                        ? "text-text-muted opacity-60"
                        : option.value === value
                          ? "bg-surface-2 font-bold text-primary"
                          : "text-text",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{option.label}</span>
                      {option.description ? (
                        <span className="block truncate text-text-muted">{option.description}</span>
                      ) : null}
                    </span>
                    {option.value === value ? (
                      <IconCheck className="icon-sm shrink-0 text-primary" aria-hidden="true" />
                    ) : null}
                  </button>
                ))
              ) : (
                <p role="status" className="p-3 text-small text-text-muted">
                  {t("ui.select.noResults", { query })}
                </p>
              )}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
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
}
