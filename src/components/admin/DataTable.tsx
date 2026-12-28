import {
  IconChevronLeft,
  IconChevronRight,
  IconDots,
  IconDownload,
  IconEye,
  IconSearch,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { formatNumber } from "@/lib/format";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";
import { AdminBadge, AdminButton, AdminDrawer, AdminIconButton, AdminState } from "./AdminPrimitives";

export interface AdminColumn<T> {
  key: string;
  label: string;
  value?: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  hideBelowXl?: boolean;
}

export interface AdminFilter<T> {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  value: (row: T) => string;
}

export interface AdminRowAction<T> {
  label: string;
  icon?: Icon;
  danger?: boolean;
  run: (rows: T[]) => void;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: AdminColumn<T>[];
  title: string;
  search?: (row: T) => string;
  filters?: AdminFilter<T>[];
  actions?: (row: T) => AdminRowAction<T>[];
  bulkActions?: (rows: T[]) => AdminRowAction<T>[];
  detail?: (row: T) => ReactNode;
  detailTitle?: (row: T) => string;
  onOpen?: (row: T) => void;
  pageSize?: number;
  prefix?: string;
  compact?: boolean;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  mobileCards?: boolean;
}

function downloadCsv<T>(name: string, columns: AdminColumn<T>[], rows: T[]) {
  const cell = (value: string | number | undefined) => {
    const text = value == null ? "" : String(value);
    const safe = /^\s*[=+@-]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [columns.map((column) => cell(column.label)), ...rows.map((row) => columns.map((column) => cell(column.value?.(row))))]
    .map((row) => row.join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${name}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RowMenu<T>({ row, actions, onView, viewLabel }: { row: T; actions: AdminRowAction<T>[]; onView?: () => void; viewLabel: string }) {
  const [open, setOpen] = useState(false);
  const items = [...(onView ? [{ label: viewLabel, icon: IconEye as Icon, run: () => onView() }] : []), ...actions];
  if (!items.length) return null;
  return <div className="relative"><AdminIconButton label={t("admin.common.rowActions")} aria-expanded={open} onClick={(event) => { event.stopPropagation(); setOpen(!open); }}><IconDots className="icon-md" /></AdminIconButton>{open ? <div className="absolute end-0 top-full z-30 mt-1 w-44 rounded-lg border border-admin-line bg-admin-paper p-1 shadow-float" onClick={(event) => event.stopPropagation()}>{items.map((item, index) => { const Glyph = item.icon; return <button key={`${item.label}-${index}`} type="button" onClick={() => { setOpen(false); item.run([row]); }} className={cn("flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-start text-xs hover:bg-admin-soft", item.danger && "text-admin-red")}>{Glyph ? <Glyph className="icon-sm" /> : null}{item.label}</button>; })}</div> : null}</div>;
}

/** One table implementation for every admin collection; state is shareable in the URL. */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  title,
  search,
  filters = [],
  actions,
  bulkActions,
  detail,
  detailTitle,
  onOpen,
  pageSize = 10,
  prefix = "",
  compact = false,
  loading = false,
  error,
  onRetry,
  mobileCards = false,
}: DataTableProps<T>) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selected, setSelected] = useState<string[]>([]);
  const get = (key: string) => searchParams.get(prefix + key) ?? "";
  const patch = (values: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(values)) {
      const name = prefix + key;
      if (value == null || value === "") next.delete(name); else next.set(name, value);
    }
    if (resetPage) next.delete(prefix + "page");
    setSearchParams(next, { replace: true });
  };
  const query = get("q").trim().toLocaleLowerCase("fa");
  const filtered = useMemo(() => rows.filter((row) => {
    // URL params are the source of truth; rows/columns define the current result set.
    const read = (key: string) => searchParams.get(prefix + key) ?? "";
    if (query && !normalize([row.id, search?.(row), ...columns.map((column) => column.value?.(row) ?? "")].join(" ")).includes(query)) return false;
    return filters.every((filter) => !read(filter.key) || filter.value(row) === read(filter.key));
  }), [rows, query, searchParams, filters, columns, search, prefix]);
  const sortKey = get("sort");
  const sortColumn = columns.find((column) => column.key === sortKey);
  const sorted = useMemo(() => {
    if (!sortColumn) return filtered;
    const direction = (searchParams.get(prefix + "order") ?? "") === "desc" ? -1 : 1;
    const value = sortColumn.sortValue ?? sortColumn.value;
    if (!value) return filtered;
    return [...filtered].sort((a, b) => {
      const left = value(a);
      const right = value(b);
      const comparison = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "fa", { numeric: true });
      return comparison * direction;
    });
  }, [filtered, sortColumn, searchParams, prefix]);
  const sizes = Array.from(new Set([pageSize, 5, 10, 20, 50])).sort((a, b) => a - b);
  const size = sizes.includes(Number(get("size"))) ? Number(get("size")) : pageSize;
  const pageCount = Math.max(1, Math.ceil(sorted.length / size));
  const page = Math.min(pageCount, Math.max(1, Number(get("page")) || 1));
  const visible = compact ? sorted.slice(0, 5) : sorted.slice((page - 1) * size, page * size);
  const selectedRows = sorted.filter((row) => selected.includes(row.id));
  const allVisible = visible.length > 0 && visible.every((row) => selected.includes(row.id));
  const openDetail = (row: T) => {
    if (onOpen) onOpen(row); else patch({ detail: row.id }, false);
  };
  const detailRow = detail ? rows.find((row) => row.id === get("detail")) : undefined;
  const exportRows = (items: T[]) => downloadCsv(title, columns, items);
  const rowActions = (row: T) => actions?.(row) ?? [];
  const bulk = selectedRows.length ? bulkActions?.(selectedRows) ?? [] : [];
  const hasFilters = Boolean(query || filters.some((filter) => get(filter.key)));
  const clearFilters = () => patch({ q: null, ...Object.fromEntries(filters.map((filter) => [filter.key, null])) });

  return <AdminState loading={loading} error={error} onRetry={onRetry} empty={!loading && !error && rows.length === 0}>
    <div className="overflow-hidden rounded-xl border border-admin-line bg-admin-paper shadow-card">
      {!compact ? <><div className="flex flex-col gap-3 border-b border-admin-line p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <label className="flex min-h-9 min-w-52 flex-1 items-center gap-2 rounded-lg border border-admin-line bg-admin-canvas px-3 focus-within:border-admin-primary sm:max-w-80"><IconSearch className="icon-sm text-admin-muted" /><input aria-label={t("admin.common.searchIn", { title })} value={get("q")} onChange={(event) => patch({ q: event.target.value })} placeholder={t("ui.search.placeholder")} className="min-w-0 flex-1 bg-transparent text-xs outline-none" />{get("q") ? <button type="button" aria-label={t("admin.common.clearSearch")} onClick={() => patch({ q: null })}><IconX className="icon-sm text-admin-muted" /></button> : null}</label>
          {filters.map((filter) => <label key={filter.key} className="relative"><span className="sr-only">{filter.label}</span><select aria-label={filter.label} value={get(filter.key)} onChange={(event) => patch({ [filter.key]: event.target.value || null })} className={cn("admin-field min-h-9 w-auto cursor-pointer appearance-none pe-7 text-xs", get(filter.key) && "border-admin-primary text-admin-primary")}><option value="">{t("admin.common.allOf", { label: filter.label })}</option>{filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}
          {hasFilters ? <AdminButton tone="ghost" size="sm" onClick={clearFilters}>{t("admin.common.clearFilters")}</AdminButton> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedRows.length ? <AdminBadge tone="primary">{t("admin.common.selectedCount", { count: formatNumber(selectedRows.length) })}</AdminBadge> : null}
          {bulk.map((action, index) => { const Glyph = action.icon; return <AdminButton key={`${action.label}-${index}`} tone={action.danger ? "danger" : "soft"} size="sm" onClick={() => action.run(selectedRows)}>{Glyph ? <Glyph className="icon-sm" /> : null}{action.label}</AdminButton>; })}
          <AdminButton tone="soft" size="sm" onClick={() => exportRows(selectedRows.length ? selectedRows : sorted)}><IconDownload className="icon-sm" />{t("admin.common.exportCsv")}</AdminButton>
        </div>
      </div>
      {selectedRows.length && bulk.length ? <div className="flex flex-wrap items-center gap-2 border-b border-admin-line bg-admin-soft px-4 py-2"><span className="text-xs font-bold">{t("admin.common.rowsSelected", { count: formatNumber(selectedRows.length) })}</span>{bulk.map((action, index) => <AdminButton key={`${action.label}-${index}`} tone={action.danger ? "danger" : "ghost"} size="sm" onClick={() => action.run(selectedRows)}>{action.label}</AdminButton>)}<button type="button" className="ms-auto text-xs text-admin-muted" onClick={() => setSelected([])}>{t("admin.common.clearSelection")}</button></div> : null}
      </> : null}
      {mobileCards ? <div className="divide-y divide-border sm:hidden">{visible.map((row) => <article key={row.id} className="p-4">
        {!compact && (actions || detail || onOpen) ? <div className="mb-3 flex items-center justify-between gap-2">
          <input type="checkbox" aria-label={t("admin.common.selectRow", { title })} checked={selected.includes(row.id)} onChange={() => setSelected((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])} className="size-4" />
          <RowMenu row={row} actions={rowActions(row)} onView={detail || onOpen ? () => openDetail(row) : undefined} viewLabel={t("admin.common.view")} />
        </div> : null}
        <dl className="grid gap-3">{columns.map((column) => <div key={column.key} className="flex items-start justify-between gap-3">
          <dt className="w-1/3 shrink-0 text-xs font-bold text-text-muted">{column.label}</dt>
          <dd className="w-2/3 min-w-0 text-end text-xs">{column.render ? column.render(row) : column.value?.(row) ?? "—"}</dd>
        </div>)}</dl>
      </article>)}{!visible.length && rows.length > 0 ? <div className="p-8 text-center text-sm text-text-muted">{t("admin.common.noFilterResults")}<button type="button" className="ms-2 text-primary" onClick={clearFilters}>{t("admin.common.clearFilters")}</button></div> : null}</div> : null}
      <div className={cn("admin-scrollbar max-w-full overflow-x-auto", mobileCards && "hidden sm:block")}>
        <table className="w-full admin-table-minw border-collapse text-start text-xs" aria-label={title}>
          <thead className="bg-admin-canvas text-caption text-admin-muted"><tr>{!compact ? <th className="w-10 px-3 py-3"><input type="checkbox" aria-label={t("admin.common.selectAllRows")} checked={allVisible} ref={(element) => { if (element) element.indeterminate = !allVisible && visible.some((row) => selected.includes(row.id)); }} onChange={() => setSelected(allVisible ? selected.filter((id) => !visible.some((row) => row.id === id)) : Array.from(new Set([...selected, ...visible.map((row) => row.id)])))} className="size-4 accent-admin-primary" /></th> : null}{columns.map((column) => <th key={column.key} scope="col" aria-sort={sortColumn?.key === column.key ? get("order") === "desc" ? "descending" : "ascending" : "none"} className={cn("whitespace-nowrap px-3 py-3 text-start font-bold", column.hideBelowXl && "hidden xl:table-cell", column.className)}><button type="button" className="inline-flex items-center gap-1" onClick={() => patch({ sort: column.key, order: sortColumn?.key === column.key && get("order") !== "desc" ? "desc" : "asc" })}>{column.label}{sortColumn?.key === column.key ? <span>{get("order") === "desc" ? <IconChevronLeft className="icon-sm" /> : <IconChevronRight className="icon-sm" />}</span> : null}</button></th>)}{!compact && (actions || detail || onOpen) ? <th className="w-12 px-2 py-3"><span className="sr-only">{t("admin.common.actions")}</span></th> : null}</tr></thead>
          <tbody className="divide-y divide-admin-line">{visible.map((row) => <tr key={row.id} onClick={() => (detail || onOpen) && openDetail(row)} className={cn("transition-motion hover:bg-admin-soft", (detail || onOpen) && "cursor-pointer")}>{!compact ? <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={t("admin.common.selectRow", { title })} checked={selected.includes(row.id)} onChange={() => setSelected((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])} className="size-4 accent-admin-primary" /></td> : null}{columns.map((column) => <td key={column.key} className={cn("whitespace-nowrap px-3 py-3", column.hideBelowXl && "hidden xl:table-cell", column.className)}>{column.render ? column.render(row) : column.value?.(row) ?? "—"}</td>)}{!compact && (actions || detail || onOpen) ? <td className="px-2 py-2" onClick={(event) => event.stopPropagation()}><RowMenu row={row} actions={rowActions(row)} onView={detail || onOpen ? () => openDetail(row) : undefined} viewLabel={t("admin.common.view")} /></td> : null}</tr>)}</tbody>
        </table>
        {!visible.length && rows.length > 0 ? <div className="p-8 text-center text-sm text-admin-muted">{t("admin.common.noFilterResults")}<button type="button" className="ms-2 text-admin-primary" onClick={clearFilters}>{t("admin.common.clearFilters")}</button></div> : null}
      </div>
      {!compact ? <div className="flex flex-col gap-3 border-t border-admin-line p-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2 text-caption text-admin-muted"><span>{t("admin.common.showingRange", { from: formatNumber(sorted.length ? (page - 1) * size + 1 : 0), to: formatNumber(Math.min(page * size, sorted.length)), total: formatNumber(sorted.length) })}</span><select aria-label={t("admin.common.rowsPerPage")} value={size} onChange={(event) => patch({ size: event.target.value })} className="admin-field min-h-8 w-auto px-2 text-xs">{sizes.map((item) => <option key={item} value={item}>{t("admin.common.rowsCount", { count: formatNumber(item) })}</option>)}</select></div><div className="flex items-center gap-1"><AdminIconButton label={t("admin.common.prevPage")} disabled={page <= 1} onClick={() => patch({ page: String(page - 1) }, false)}><IconChevronRight className="icon-sm" /></AdminIconButton><span className="min-w-16 text-center text-xs">{t("admin.common.xOfY", { first: formatNumber(page), second: formatNumber(pageCount) })}</span><AdminIconButton label={t("admin.common.nextPage")} disabled={page >= pageCount} onClick={() => patch({ page: String(page + 1) }, false)}><IconChevronLeft className="icon-sm" /></AdminIconButton></div></div> : null}
    </div>
    {detailRow && detail ? <AdminDrawer open onOpenChange={(open) => { if (!open) patch({ detail: null }, false); }} title={detailTitle?.(detailRow) ?? title} wide>{detail(detailRow)}</AdminDrawer> : null}
  </AdminState>;
}

function normalize(value: string): string {
  return value.toLocaleLowerCase("fa").replace(/[يى]/g, t("admin.common.textNormalizeYeh")).replace(/ك/g, t("admin.common.textNormalizeKaf"));
}
