import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import {
  IconAlertCircle,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconInfoCircle,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { DatePicker } from "@/components/base/DatePicker";
import { Skeleton } from "@/components/base/Skeleton";
import { t } from "@/i18n";
import { formatNumber, formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

export type AdminTone = "primary" | "success" | "info" | "warning" | "danger" | "neutral";

const badgeTones: Record<AdminTone, string> = {
  primary: "bg-admin-soft text-admin-primary",
  success: "bg-success-bg text-admin-green",
  info: "bg-info-bg text-admin-blue",
  warning: "bg-admin-orange-soft text-admin-orange",
  danger: "bg-danger-bg text-admin-red",
  neutral: "bg-admin-soft text-admin-muted",
};

export function AdminBadge({ tone = "neutral", dot = false, children, className }: {
  tone?: AdminTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-caption font-bold", badgeTones[tone], className)}>
      {dot ? <span className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function AdminButton({ tone = "primary", size = "md", className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "soft" | "danger" | "ghost";
  size?: "sm" | "md";
}) {
  const tones = {
    primary: "bg-admin-primary text-white hover:bg-admin-primary-strong",
    soft: "border border-admin-line bg-admin-paper text-text hover:bg-admin-soft",
    danger: "bg-danger-bg text-admin-red hover:bg-admin-red-soft",
    ghost: "text-admin-muted hover:bg-admin-soft hover:text-admin-primary",
  };
  return (
    <button
      type="button"
      className={cn("pressable inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-bold transition-motion", size === "sm" ? "min-h-8 px-3 text-caption" : "min-h-10 px-4 text-compact", tones[tone], className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function AdminIconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} className={cn("pressable grid size-9 shrink-0 place-items-center rounded-lg text-admin-muted transition-motion hover:bg-admin-soft hover:text-admin-primary", className)} {...rest}>
      {children}
    </button>
  );
}

export function AdminAvatar({ src, name, id, className }: { src?: string | null; name: string; id?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0) || t("admin.common.unknownInitial");
  return (
    <span className={cn("relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-admin-soft text-admin-primary", className)} data-admin-avatar={id}>
      {src && !failed ? (
        <img src={mediaUrl(src)} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : <span className="text-xs font-extrabold">{initial}</span>}
    </span>
  );
}

export function AdminPanel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-xl border border-admin-line bg-admin-paper shadow-card", className)}>{children}</section>;
}

export interface AdminPageHeaderProps {
  breadcrumb: string[];
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({ breadcrumb, title, description, actions }: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-admin-line pb-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <nav aria-label={t("admin.common.breadcrumbLabel")} className="mb-2 flex flex-wrap items-center gap-1 text-caption text-admin-muted">
          {breadcrumb.map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <IconChevronLeft className="icon-sm" aria-hidden="true" /> : null}
              <span className={index === breadcrumb.length - 1 ? "text-admin-primary" : ""}>{item}</span>
            </span>
          ))}
        </nav>
        <h1 className="text-admin-title font-extrabold leading-tight text-text">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-compact text-admin-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:flex-nowrap">{actions}</div> : null}
    </header>
  );
}

export function AdminTabs({ items, value, onChange, label }: {
  items: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="admin-scrollbar flex gap-1 overflow-x-auto border-b border-admin-line">
      {items.map((item) => (
        <button key={item.id} type="button" role="tab" aria-selected={value === item.id} onClick={() => onChange(item.id)} className={cn("pressable relative min-h-11 shrink-0 px-3 text-compact font-bold", value === item.id ? "text-admin-primary" : "text-admin-muted hover:text-text")}>
          {item.label}
          {item.count !== undefined ? <span className="ms-1.5 rounded-full bg-admin-soft px-1.5 py-0.5 text-micro">{formatNumber(item.count)}</span> : null}
          {value === item.id ? <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-admin-primary" /> : null}
        </button>
      ))}
    </div>
  );
}

export function AdminState({ loading, error, empty, onRetry, children, skeleton = true }: {
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  onRetry?: () => void;
  children: ReactNode;
  skeleton?: boolean;
}) {
  if (loading) return skeleton ? <div className="grid gap-3" aria-busy="true" aria-label={t("admin.common.loading")}><Skeleton className="h-24 w-full rounded-xl" /><Skeleton className="h-40 w-full rounded-xl" /></div> : null;
  if (error) return <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-admin-line bg-admin-paper p-8 text-center"><IconAlertCircle className="icon-lg text-admin-red" /><p className="text-sm text-admin-red">{t("admin.common.error")}</p>{onRetry ? <AdminButton tone="soft" onClick={onRetry}>{t("admin.common.retry")}</AdminButton> : null}</div>;
  if (empty) return <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-admin-line bg-admin-paper p-10 text-center"><IconInfoCircle className="icon-lg text-admin-muted" /><p className="text-sm text-admin-muted">{t("admin.common.empty")}</p></div>;
  return <>{children}</>;
}

function sparkPath(values: number[], width: number, height: number): string {
  if (values.length === 0) return "";
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  return values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - ((value - min) / range) * (height - 8) - 4;
    return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

export function AdminSparkline({ values, tone = "primary", label }: { values: number[]; tone?: "primary" | "success" | "info" | "warning" | "danger"; label: string }) {
  const color = { primary: "var(--admin-primary)", success: "var(--admin-green)", info: "var(--admin-blue)", warning: "var(--admin-orange)", danger: "var(--admin-red)" }[tone];
  return <svg viewBox="0 0 120 44" role="img" aria-label={label} className="h-11 w-28 overflow-visible" preserveAspectRatio="none"><path d={`${sparkPath(values, 120, 44)} L120,44 L0,44 Z`} fill={color} opacity="0.09" /><path d={sparkPath(values, 120, 44)} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function AdminStatCard({ icon: Glyph, label, value, unit, change, series, tone = "primary", onClick }: {
  icon: Icon;
  label: string;
  value: string | number;
  unit?: string;
  change?: number;
  series: number[];
  tone?: "primary" | "success" | "info" | "warning" | "danger";
  onClick?: () => void;
}) {
  const content = <><div className="flex items-start justify-between gap-2"><div><p className="text-caption font-medium text-admin-muted">{label}</p><p className="mt-2 text-admin-title font-extrabold tracking-tight text-text">{typeof value === "number" ? formatNumber(value) : value}{unit ? <span className="ms-1 text-micro font-medium text-admin-muted">{unit}</span> : null}</p></div><span className={cn("grid size-9 place-items-center rounded-lg", tone === "success" ? "bg-success-bg text-admin-green" : tone === "info" ? "bg-info-bg text-admin-blue" : tone === "warning" ? "bg-admin-orange-soft text-admin-orange" : "bg-admin-soft text-admin-primary")}><Glyph className="icon-md" /></span></div><div className="mt-3 flex items-end justify-between gap-2"><AdminSparkline values={series} tone={tone} label={label} />{change !== undefined ? <span className={cn("mb-1 text-micro font-bold", change >= 0 ? "text-admin-green" : "text-admin-red")}>{formatPercent(change)}</span> : null}</div></>;
  return onClick ? <button type="button" onClick={onClick} className="admin-stat-card rounded-xl border border-admin-line bg-admin-paper p-4 text-start shadow-card transition-transform hover:-translate-y-0.5">{content}</button> : <div className="rounded-xl border border-admin-line bg-admin-paper p-4 shadow-card">{content}</div>;
}

export function AdminTrendChart({ current, previous, labels, monetary = false }: { current: number[]; previous: number[]; labels: string[]; monetary?: boolean }) {
  const width = 720;
  const height = 230;
  const pad = 28;
  const all = [...current, ...previous];
  const max = Math.max(...all, 1) * 1.12;
  const min = Math.min(...all, 0);
  const range = max - min || 1;
  const point = (value: number, index: number, length: number) => ({
    x: pad + (length <= 1 ? 0 : (index / (length - 1)) * (width - pad * 2)),
    y: height - pad - ((value - min) / range) * (height - pad * 2),
  });
  const path = (values: number[]) => values.map((value, index) => {
    const p = point(value, index, values.length);
    return `${index === 0 ? "M" : "L"}${p.x},${p.y}`;
  }).join(" ");
  const currentPath = path(current);
  const area = current.length ? `${currentPath} L${point(current[current.length - 1]!, current.length - 1, current.length).x},${height - pad} L${pad},${height - pad} Z` : "";
  return <div className="w-full" role="img" aria-label={t("admin.common.trendChartLabel")}><svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full" preserveAspectRatio="none"><defs><linearGradient id="admin-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--admin-primary)" stopOpacity="0.22" /><stop offset="1" stopColor="var(--admin-primary)" stopOpacity="0" /></linearGradient></defs>{[0.25, 0.5, 0.75].map((fraction) => <line key={fraction} x1={pad} x2={width - pad} y1={pad + (height - pad * 2) * fraction} y2={pad + (height - pad * 2) * fraction} stroke="var(--admin-line)" strokeDasharray="4 6" />)}<path d={area} fill="url(#admin-trend-fill)" /><path d={path(previous)} fill="none" stroke="var(--admin-primary)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 7" /><path d={currentPath} fill="none" stroke="var(--admin-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{current.map((value, index) => { const p = point(value, index, current.length); return <circle key={index} cx={p.x} cy={p.y} r={index === current.length - 1 ? 5 : 2.5} fill="var(--admin-paper)" stroke="var(--admin-primary)" strokeWidth="2" />; })}{labels.map((label, index) => { const p = point(0, index, labels.length); return <text key={`${label}-${index}`} x={p.x} y={height - 5} textAnchor={index === 0 ? "start" : index === labels.length - 1 ? "end" : "middle"} fill="var(--admin-muted)" fontSize="11">{label}</text>; })}</svg><div className="mt-1 flex items-center gap-4 text-micro text-admin-muted"><span className="flex items-center gap-1.5"><span className="h-0.5 w-5 bg-admin-primary" />{t("admin.common.currentPeriod")}</span><span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-admin-primary" />{t("admin.common.previousPeriod")}</span>{monetary ? <span className="ms-auto">{t("common.currency")}</span> : null}</div></div>;
}

export function AdminDonutChart({ parts, total }: { parts: { label: string; value: number; color: string }[]; total: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offsets = parts.map((_, index) => parts.slice(0, index).reduce((sum, part) => sum + (total ? (part.value / total) * circumference : 0), 0));
  return <div className="flex flex-col items-center gap-5"><div className="relative size-40 shrink-0"><svg viewBox="0 0 140 140" className="size-full -rotate-90" role="img" aria-label={t("admin.common.totalOf", { value: formatNumber(total) })}><circle cx="70" cy="70" r={radius} fill="none" stroke="var(--admin-soft)" strokeWidth="18" />{parts.map((part, index) => { const length = total ? (part.value / total) * circumference : 0; return <circle key={part.label} cx="70" cy="70" r={radius} fill="none" stroke={part.color} strokeWidth="18" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offsets[index]} />; })}</svg><div className="absolute inset-0 grid place-items-center text-center"><div><p className="text-2xl font-extrabold">{formatNumber(total)}</p><p className="text-micro text-admin-muted">{t("admin.common.totalBookings")}</p></div></div></div><div className="grid w-full max-w-56 grid-cols-2 gap-x-4 gap-y-3">{parts.map((part) => <div key={part.label} className="flex items-center gap-2 text-caption"><span className="size-2 rounded-full" style={{ background: part.color }} /><span className="text-admin-muted">{part.label}</span><b className="ms-auto">{formatNumber(part.value)}</b></div>)}</div></div>;
}

export interface AdminDateRange { from: Date; to: Date }

export function AdminDateRangePicker({ value, onChange }: { value: AdminDateRange; onChange: (range: AdminDateRange) => void }) {
  const [open, setOpen] = useState(false);
  const days = Math.round((value.to.getTime() - value.from.getTime()) / 86_400_000) + 1;
  const presets = [7, 30, 90];
  return <Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger asChild><button type="button" className="admin-field flex min-w-44 items-center justify-between gap-2 text-start text-compact"><span className="flex items-center gap-2"><span className="text-admin-muted">{t("admin.common.daysAgo", { days: formatNumber(days) })}</span></span><IconChevronDown className="icon-sm text-admin-muted" /></button></Popover.Trigger><Popover.Portal><Popover.Content align="end" sideOffset={6} className="admin-dialog z-70 w-80 rounded-xl border border-admin-line bg-admin-paper p-4 shadow-float"><div className="mb-3 flex gap-2">{presets.map((preset) => <AdminButton key={preset} size="sm" tone={days === preset ? "primary" : "soft"} onClick={() => { const to = new Date(); const from = new Date(to.getTime() - (preset - 1) * 86_400_000); onChange({ from, to }); setOpen(false); }}>{t("admin.common.daysCount", { days: formatNumber(preset) })}</AdminButton>)}</div><div className="grid gap-3"><DatePicker label={t("admin.common.fromDate")} value={value.from} onChange={(from) => from && onChange({ ...value, from })} contentClassName="admin-popover" /><DatePicker label={t("admin.common.toDate")} value={value.to} onChange={(to) => to && onChange({ ...value, to })} contentClassName="admin-popover" /></div></Popover.Content></Popover.Portal></Popover.Root>;
}

export function AdminConfirmDialog({ open, onOpenChange, title, description, confirmLabel = t("admin.common.confirm"), onConfirm, danger = false, busy = false, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  danger?: boolean;
  busy?: boolean;
  children?: ReactNode;
}) {
  return <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}><DialogPrimitive.Portal><DialogPrimitive.Overlay className="admin-dialog-backdrop" /><DialogPrimitive.Content className="admin-dialog start-1/2 top-1/2 dialog-width-gutter max-w-md translate-x-1/2 -translate-y-1/2 rounded-xl border border-admin-line bg-admin-paper p-5 shadow-float"><div className="flex items-start justify-between gap-3"><DialogPrimitive.Title className="text-base font-extrabold">{title}</DialogPrimitive.Title><DialogPrimitive.Close asChild><AdminIconButton label={t("ui.close")}><IconX className="icon-md" /></AdminIconButton></DialogPrimitive.Close></div><DialogPrimitive.Description className="mt-3 text-sm leading-6 text-admin-muted">{description}</DialogPrimitive.Description>{children}<div className="mt-6 flex justify-end gap-2"><AdminButton tone="soft" onClick={() => onOpenChange(false)}>{t("common.cancel")}</AdminButton><AdminButton tone={danger ? "danger" : "primary"} disabled={busy} onClick={onConfirm}>{busy ? t("admin.common.saving") : confirmLabel}</AdminButton></div></DialogPrimitive.Content></DialogPrimitive.Portal></DialogPrimitive.Root>;
}

export function AdminDrawer({ open, onOpenChange, title, description, children, footer, wide = false }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}><DialogPrimitive.Portal><DialogPrimitive.Overlay className="admin-dialog-backdrop" /><DialogPrimitive.Content className={cn("admin-dialog inset-y-0 end-0 flex w-full flex-col border-s border-admin-line bg-admin-paper shadow-float", wide ? "max-w-2xl" : "max-w-lg")}><div className="flex items-start justify-between gap-3 border-b border-admin-line p-5"><div><DialogPrimitive.Title className="text-lg font-extrabold">{title}</DialogPrimitive.Title>{description ? <DialogPrimitive.Description className="mt-1 text-xs text-admin-muted">{description}</DialogPrimitive.Description> : null}</div><DialogPrimitive.Close asChild><AdminIconButton label={t("ui.close")}><IconX className="icon-md" /></AdminIconButton></DialogPrimitive.Close></div><div className="admin-scrollbar min-h-0 flex-1 overflow-y-auto p-5">{children}</div>{footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-admin-line p-4">{footer}</div> : null}</DialogPrimitive.Content></DialogPrimitive.Portal></DialogPrimitive.Root>;
}

interface AdminToastInput { title: string; description?: string; tone?: "success" | "info" | "danger" }
interface AdminToastItem extends AdminToastInput { id: number }
const AdminToastContext = createContext<{ showToast: (input: AdminToastInput) => void } | null>(null);

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<AdminToastItem[]>([]);
  const value = useMemo(() => ({ showToast: (input: AdminToastInput) => { const id = Date.now() + Math.random(); setItems((current) => [...current, { ...input, id }]); window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4500); } }), []);
  return <AdminToastContext.Provider value={value}>{children}<div className="admin-toast-viewport" aria-live="polite">{items.map((item) => <div key={item.id} className="admin-toast"><span className={item.tone === "danger" ? "text-admin-red" : item.tone === "success" ? "text-admin-green" : "text-admin-primary"}>{item.tone === "success" ? <IconCheck className="icon-md" /> : <IconInfoCircle className="icon-md" />}</span><div className="min-w-0 flex-1"><p className="text-xs font-bold">{item.title}</p>{item.description ? <p className="mt-1 text-caption text-admin-muted">{item.description}</p> : null}</div><button type="button" aria-label={t("ui.close")} onClick={() => setItems((current) => current.filter((toast) => toast.id !== item.id))}><IconX className="icon-sm text-admin-muted" /></button></div>)}</div></AdminToastContext.Provider>;
}

export function useAdminToast() {
  const context = useContext(AdminToastContext);
  if (!context) throw new Error("useAdminToast must be used inside AdminToastProvider");
  return context;
}
