import { IconArrowBackUp, IconCheck } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import {
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminPanel,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  AdminField,
  AdminSearchableSelect,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { formatCardNumber, formatIban } from "@/lib/payoutAccount";
import { adminService } from "@/services";
import type { SettlementData, SettlementHistoryItem } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

type HistoryRow = SettlementHistoryItem & { id: string };

function reverseTargetId(item: SettlementHistoryItem): string {
  return item.settlement.id;
}

export function AdminSettlements({ onChanged }: { onChanged?: () => void }) {
  const { showToast } = useAdminToast();
  const resource = useAdminData("admin-settlements", () => adminService.getSettlements());
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ key: string; ids: string[] } | null>(null);
  const [date, setDate] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [reversing, setReversing] = useState<HistoryRow | null>(null);
  const [reversalReason, setReversalReason] = useState("");

  const record = async (reload: () => void) => {
    const businessId = selectedBusinessId ?? resource.data?.businesses[0]?.businessId ?? "";
    const business = resource.data?.businesses.find((item) => item.businessId === businessId);
    const groups = [...new Set(business?.eligibleRows.map((row) => row.bookingId) ?? [])];
    const selectionKey = `${businessId}:${groups.join(",")}`;
    const bookingIds = selection?.key === selectionKey ? selection.ids : groups;
    if (!businessId || bookingIds.length === 0 || !date || !bankReference.trim()) {
      showToast({ title: t("frontend.settlement.required"), tone: "danger" });
      return;
    }
    setBusy(true);
    try {
      await adminService.recordSettlement({ businessId, bookingIds, settlementDate: date, bankReference, note });
      showToast({ title: t("frontend.settlement.recorded"), tone: "success" });
      setBankReference("");
      setNote("");
      reload();
      onChanged?.();
    } catch (reason) {
      showToast({ title: adminErrorMessage(reason), tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  const confirmReverse = async (reload: () => void) => {
    if (!reversing || !reversalReason.trim()) return;
    setBusy(true);
    try {
      await adminService.reverseSettlement({ settlementId: reverseTargetId(reversing), reason: reversalReason.trim() });
      showToast({ title: t("frontend.settlement.reversedMessage"), tone: "success" });
      setReversing(null);
      setReversalReason("");
      reload();
      onChanged?.();
    } catch (reason) {
      showToast({ title: adminErrorMessage(reason), tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  return <AdminState resource={resource}>{(data, reload) => {
    const businessId = selectedBusinessId ?? data.businesses[0]?.businessId ?? "";
    const business: SettlementData | undefined = data.businesses.find((item) => item.businessId === businessId);
    const groups = [...new Set(business?.eligibleRows.map((row) => row.bookingId) ?? [])];
    const selectionKey = `${businessId}:${groups.join(",")}`;
    const bookingIds = selection?.key === selectionKey ? selection.ids : groups;
    const selectedRows = business?.eligibleRows.filter((row) => bookingIds.includes(row.bookingId)) ?? [];
    const total = selectedRows.reduce((sum, row) => sum + row.amount, 0);
    const toggleGroup = (bookingId: string) => {
      const next = bookingIds.includes(bookingId)
        ? bookingIds.filter((id) => id !== bookingId)
        : [...bookingIds, bookingId];
      setSelection({ key: selectionKey, ids: next });
    };
    const historyRows: HistoryRow[] = (business?.history ?? []).map((item) => ({ ...item, id: item.settlement.id }));
    const historyColumns: AdminColumn<HistoryRow>[] = [
      {
        key: "date",
        label: t("frontend.settlement.date"),
        value: (row) => row.settlement.settlementDate,
        render: (row) => formatJalaliDate(`${row.settlement.settlementDate}T12:00:00Z`),
      },
      {
        key: "amount",
        label: t("admin.common.amount"),
        value: (row) => row.settlement.amount,
        render: (row) => `${formatNumber(row.settlement.amount)} ${t("common.currency")}`,
      },
      {
        key: "bankReference",
        label: t("frontend.settlement.bankReference"),
        value: (row) => row.settlement.bankReference,
      },
      {
        key: "note",
        label: t("frontend.settlement.note"),
        value: (row) => row.settlement.note ?? "",
        render: (row) => row.settlement.note || "—",
        hideBelowXl: true,
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (row) => row.status,
        render: (row) => <span className="flex flex-col gap-1">
          <AdminBadge tone={row.status === "settled" ? "success" : "danger"} dot>
            {t(row.status === "settled" ? "frontend.settlement.settled" : "frontend.settlement.reversed")}
          </AdminBadge>
          {row.reversal ? <span className="text-caption text-admin-muted">{row.reversal.reason}</span> : null}
        </span>,
      },
    ];
    const panel = (title: string, children: ReactNode) => <AdminPanel className="p-4">
      <h3 className="pb-3 text-sm font-extrabold">{title}</h3>
      {children}
    </AdminPanel>;

    return <div className="flex flex-col gap-4">
      <AdminSearchableSelect
        label={t("frontend.settlement.business")}
        value={businessId || null}
        options={data.businesses.map((item) => ({ value: item.businessId, label: item.businessName }))}
        onChange={(value) => setSelectedBusinessId(value)}
      />
      {panel(t("frontend.settlement.eligible"), business ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-admin-muted">{t("frontend.settlement.eligibleTotal")}</p>
            <AdminBadge tone="success">{formatNumber(business.eligibleTotal)} {t("common.currency")}</AdminBadge>
          </div>
          {business.pendingRequest ? (
            <p className="rounded-md bg-admin-soft px-3 py-2 text-xs leading-6 text-admin-muted">
              {t("frontend.settlement.adminRequestNotice", {
                amount: `${formatNumber(business.pendingRequest.amount)} ${t("common.currency")}`,
                destination: business.pendingRequest.method === "card"
                  ? formatCardNumber(business.pendingRequest.destination)
                  : formatIban(business.pendingRequest.destination),
              })}
            </p>
          ) : null}
          {groups.length === 0 ? (
            <p className="py-6 text-center text-xs text-admin-muted">{t("frontend.settlement.noEligible")}</p>
          ) : <div className="flex flex-col gap-2">
            <div>
              <AdminButton tone="soft" size="sm" onClick={() => setSelection({
                key: selectionKey,
                ids: bookingIds.length === groups.length ? [] : groups,
              })}>
                {bookingIds.length === groups.length ? t("common.cancel") : t("frontend.settlement.selectAll")}
              </AdminButton>
            </div>
            {groups.map((bookingId) => {
              const rows = business.eligibleRows.filter((row) => row.bookingId === bookingId);
              const amount = rows.reduce((sum, row) => sum + row.amount, 0);
              const checked = bookingIds.includes(bookingId);
              return <label key={bookingId} className="flex cursor-pointer items-center gap-3 rounded-lg border border-admin-line px-3 py-2.5 hover:bg-admin-soft">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleGroup(bookingId)}
                  className="size-4 shrink-0 accent-admin-primary"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold">{t("frontend.settlement.bookingGroup", { id: bookingId })}</span>
                  <span className="block text-caption text-admin-muted">
                    {rows.map((row) => `${row.ledgerEntryId}: ${row.amount > 0 ? "+" : "−"}${formatNumber(Math.abs(row.amount))}`).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-extrabold">{formatNumber(amount)}</span>
              </label>;
            })}
            <p className="text-sm font-extrabold">{t("frontend.settlement.eligibleTotal")}: {formatNumber(total)} {t("common.currency")}</p>
          </div>}
        </div>
      ) : <p className="py-6 text-center text-xs text-admin-muted">{t("admin.common.empty")}</p>)}

      {panel(t("frontend.settlement.title"), <div className="grid gap-4">
        <p className="text-xs leading-6 text-admin-muted">{t("frontend.settlement.externalPayment")}</p>
        <div className="grid gap-4 md:grid-cols-2">
          <AdminTextInput label={t("frontend.settlement.date")} type="date" value={date} onChange={setDate} required dir="ltr" />
          <AdminTextInput label={t("frontend.settlement.bankReference")} value={bankReference} onChange={setBankReference} required />
          <div className="md:col-span-2">
            <AdminTextInput label={t("frontend.settlement.note")} value={note} onChange={setNote} />
          </div>
        </div>
        <div>
          <AdminButton onClick={() => void record(reload)} disabled={busy || !business || groups.length === 0 || bookingIds.length === 0}>
            <IconCheck className="icon-sm" />
            {busy ? t("common.loading") : t("frontend.settlement.record")}
          </AdminButton>
        </div>
      </div>)}

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-extrabold">{t("frontend.settlement.history")}</h3>
        <DataTable<HistoryRow>
          title={t("frontend.settlement.history")}
          rows={historyRows}
          columns={historyColumns}
          pageSize={10}
          prefix="st-"
          mobileCards
          actions={(row) => row.status === "settled" ? [{
            label: t("frontend.settlement.reverse"),
            icon: IconArrowBackUp,
            danger: true,
            run: () => { setReversing(row); setReversalReason(""); },
          }] : []}
        />
      </div>

      <AdminConfirmDialog
        open={reversing !== null}
        onOpenChange={(next) => { if (!next) setReversing(null); }}
        title={t("frontend.settlement.reverse")}
        description={t("frontend.settlement.reversalHint")}
        confirmLabel={t("frontend.settlement.reverse")}
        danger
        busy={busy}
        onConfirm={() => void confirmReverse(reload)}
      >
        <div className="mt-4">
          <AdminField label={t("frontend.settlement.reversalReason")} container="div">
            <textarea
              aria-label={t("frontend.settlement.reversalReason")}
              value={reversalReason}
              onChange={(event) => setReversalReason(event.target.value)}
              rows={3}
              className="admin-field resize-y leading-6"
            />
          </AdminField>
        </div>
      </AdminConfirmDialog>
    </div>;
  }}</AdminState>;
}
