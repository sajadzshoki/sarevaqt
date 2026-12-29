import { IconCamera, IconChevronDown, IconX } from "@tabler/icons-react";
import { useId, useState, type ReactNode } from "react";
import { DatePicker } from "@/components/base/DatePicker";
import { Select, type SelectOption } from "@/components/base/Select";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";
import { AdminButton, AdminDrawer, AdminIconButton } from "./AdminPrimitives";

export function AdminField({ label, error, hint, children, className, container = "label" }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string; container?: "label" | "div" }) {
  const Tag = container;
  return <Tag className={cn("flex flex-col gap-1.5", className)}><span className="text-xs font-medium text-admin-muted">{label}</span>{children}{error ? <span role="alert" className="text-caption text-admin-red">{error}</span> : hint ? <span className="text-micro text-admin-muted">{hint}</span> : null}</Tag>;
}

export function AdminTextInput({ label, value, onChange, error, hint, type = "text", placeholder, required, dir, min, max, step }: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  dir?: "ltr" | "rtl";
  min?: number;
  max?: number;
  step?: number;
}) {
  const id = useId();
  return <AdminField label={label} error={error} hint={hint}><input id={id} aria-label={label} aria-invalid={error ? true : undefined} type={type} value={value} required={required} dir={dir} min={min} max={max} step={step} placeholder={placeholder?.trim() || (type === "number" ? t("inputExamples.number") : type === "time" ? t("inputExamples.time") : type === "password" ? t("inputExamples.password") : t("ui.input.placeholder"))} onChange={(event) => onChange(event.target.value)} className="admin-field" /></AdminField>;
}

export function AdminMoneyInput({ label, value, onChange, error, hint }: { label: string; value: number; onChange: (value: number) => void; error?: string; hint?: string }) {
  return <AdminField label={label} error={error} hint={hint}><div className="relative"><input aria-label={label} type="number" min="0" step="1000" value={value} placeholder={t("inputExamples.money")} onChange={(event) => onChange(Number(event.target.value))} className="admin-field pe-16" dir="ltr" /><span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-micro text-admin-muted">{t("common.currency")}</span></div>{value > 0 ? <span className="text-micro text-admin-muted">{formatNumber(value)} {t("common.currency")}</span> : null}</AdminField>;
}

export function AdminPercentInput({ label, value, onChange, error, hint, max = 100 }: { label: string; value: number; onChange: (value: number) => void; error?: string; hint?: string; max?: number }) {
  return <AdminField label={label} error={error} hint={hint}><div className="relative"><input aria-label={label} type="number" min="0" max={max} step="1" value={value} placeholder={t("inputExamples.percent")} onChange={(event) => onChange(Number(event.target.value))} className="admin-field pe-10" dir="ltr" /><span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-admin-muted">{t("common.percentMark")}</span></div></AdminField>;
}

export function AdminSearchableSelect({ label, value, options, onChange, error, placeholder = t("admin.common.selectPlaceholder") }: {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
}) {
  return <Select label={label} value={value} options={options} onChange={onChange} placeholder={placeholder} error={error} className="admin-field" contentClassName="admin-popover" />;
}

export function AdminDateField({ label, value, onChange, error }: { label: string; value: Date | null; onChange: (value: Date | null) => void; error?: string }) {
  return <AdminField label={label} error={error}><DatePicker label={label} value={value} onChange={onChange} clearable contentClassName="admin-popover" /></AdminField>;
}

export function AdminSwitch({ label, checked, onChange, description }: { label: string; checked: boolean; onChange: (checked: boolean) => void; description?: string }) {
  return <div className="flex items-center justify-between gap-3 rounded-lg border border-admin-line p-3"><div><p className="text-xs font-bold">{label}</p>{description ? <p className="mt-1 text-micro text-admin-muted">{description}</p> : null}</div><button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-motion", checked ? "bg-admin-primary" : "bg-admin-line")}><span className={cn("block size-5 rounded-full bg-white shadow-sm transition-transform", checked && "-translate-x-5")} /></button></div>;
}

export function AdminImageUpload({ label, value, onChange, error }: { label: string; value?: string; onChange: (value: string) => void; error?: string }) {
  const [localError, setLocalError] = useState("");
  const choose = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setLocalError(t("admin.common.imageFileRequired")); return; }
    if (file.size > 2 * 1024 * 1024) { setLocalError(t("admin.common.imageTooLarge")); return; }
    const reader = new FileReader();
    reader.onload = () => { onChange(String(reader.result)); setLocalError(""); };
    reader.readAsDataURL(file);
  };
  return <AdminField label={label} error={error || localError} container="div"><div className="flex items-center gap-3 rounded-lg border border-dashed border-admin-line p-3">{value ? <img src={mediaUrl(value)} alt={t("admin.common.imagePreview")} className="size-14 rounded-lg object-cover" /> : <span className="grid size-14 place-items-center rounded-lg bg-admin-soft text-admin-muted"><IconCamera className="icon-lg" /></span>}<div className="min-w-0 flex-1"><p className="text-xs font-bold">{t("admin.common.businessImage")}</p><p className="mt-1 text-micro text-admin-muted">{t("admin.common.imageFormatsHint")}</p></div><label className="cursor-pointer rounded-lg bg-admin-soft px-3 py-2 text-caption font-bold text-admin-primary">{t("admin.common.chooseImage")}<input type="file" accept="image/*" aria-label={label} className="sr-only" onChange={(event) => choose(event.target.files?.[0])} /></label>{value ? <AdminIconButton label={t("admin.common.removeImage")} onClick={() => onChange("")}><IconX className="icon-sm" /></AdminIconButton> : null}</div></AdminField>;
}

export function AdminGalleryUpload({ label, values, onChange, error }: { label: string; values: string[]; onChange: (values: string[]) => void; error?: string }) {
  const choose = (files: FileList | null) => {
    if (!files?.length) return;
    const readers = Array.from(files).map((file) => new Promise<string>((resolve, reject) => {
      if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) { reject(new Error("invalid")); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }));
    void Promise.all(readers).then((images) => onChange([...values, ...images])).catch(() => undefined);
  };
  return <AdminField label={label} error={error} hint={t("admin.common.multipleImagesHint")} container="div"><div className="grid gap-3">{values.length ? <div className="grid grid-cols-3 gap-2">{values.map((image, index) => <div key={`${image.slice(0, 40)}-${index}`} className="relative"><img src={mediaUrl(image)} alt={t("admin.common.imageNumber", { number: index + 1 })} className="h-20 w-full rounded-lg object-cover" /><button type="button" aria-label={t("admin.common.removeImage")} onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))} className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-black/50 text-white"><IconX className="icon-sm" /></button></div>)}</div> : null}<label className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-admin-line text-xs text-admin-primary"><IconCamera className="icon-md" />{t("admin.common.addImages")}<input type="file" accept="image/*" multiple aria-label={label} className="sr-only" onChange={(event) => choose(event.target.files)} /></label></div></AdminField>;
}

export interface AdminFormDrawerProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  initialValues: T;
  validate?: (values: T) => Partial<Record<keyof T, string>>;
  onSubmit: (values: T) => void | Promise<void>;
  children: (values: T, patch: (patch: Partial<T>) => void, errors: Partial<Record<keyof T, string>>) => ReactNode;
  submitLabel?: string;
  wide?: boolean;
}

/** The only admin create/edit form shell; pages supply fields, not another drawer system. */
export function AdminFormDrawer<T>({ open, onOpenChange, title, description, initialValues, validate, onSubmit, children, submitLabel = t("common.save"), wide = false }: AdminFormDrawerProps<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  // A form is initialized when its drawer opens; subsequent edits stay local.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) { setValues(initialValues); setErrors({}); setSubmitError(""); }
  }
  const patch = (update: Partial<T>) => setValues((current) => ({ ...current, ...update }));
  const submit = async () => {
    const nextErrors = validate?.(values) ?? {};
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setBusy(true);
    setSubmitError("");
    try { await onSubmit(values); onOpenChange(false); }
    catch (reason) { setSubmitError(reason instanceof Error ? reason.message : t("admin.common.saveChangesFailed")); }
    finally { setBusy(false); }
  };
  return <AdminDrawer open={open} onOpenChange={onOpenChange} title={title} description={description} wide={wide} footer={<><AdminButton tone="soft" onClick={() => onOpenChange(false)}>{t("common.cancel")}</AdminButton><AdminButton disabled={busy} onClick={() => void submit()}>{busy ? t("admin.common.saving") : submitLabel}</AdminButton></>}>
    <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="grid gap-4">{children(values, patch, errors)}{submitError ? <p role="alert" className="rounded-lg bg-danger-bg p-3 text-xs text-admin-red">{submitError}</p> : null}<button type="submit" className="hidden" aria-hidden="true" tabIndex={-1}><IconChevronDown /></button></form>
  </AdminDrawer>;
}
