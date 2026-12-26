import { useState } from "react";
import { AdminState } from "@/components/admin/AdminState";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { SettlementHistoryList } from "@/components/settlement/SettlementHistoryList";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { adminService } from "@/services";
import type { BookingStatus } from "@/types/models";

/** Admin-only external settlement recording; no payment provider is contacted. */
export function SettlementManager() {
  const resource = useAdminData("settlements", () => adminService.getSettlements());
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ key: string; ids: string[] } | null>(null);
  const [date, setDate] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const businessId = selectedBusinessId ?? resource.data?.businesses[0]?.businessId ?? "";
  const business = resource.data?.businesses.find((item) => item.businessId === businessId);
  const groups = [...new Set(business?.eligibleRows.map((row) => row.bookingId) ?? [])];
  const selectionKey = `${businessId}:${groups.join(",")}`;
  const bookingIds = selection?.key === selectionKey ? selection.ids : groups;
  const updateBookingIds = (next: string[] | ((current: string[]) => string[])) => {
    setSelection({ key: selectionKey, ids: typeof next === "function" ? next(bookingIds) : next });
  };
  const selectedRows = business?.eligibleRows.filter((row) => bookingIds.includes(row.bookingId)) ?? [];
  const total = selectedRows.reduce((sum, row) => sum + row.amount, 0);

  const record = async (reload: () => void) => {
    setError("");
    setMessage("");
    if (!businessId || bookingIds.length === 0 || !date || !bankReference.trim()) {
      setError(t("frontend.settlement.required"));
      return;
    }
    setBusy(true);
    try {
      await adminService.recordSettlement({ businessId, bookingIds, settlementDate: date, bankReference, note });
      setMessage(t("frontend.settlement.recorded"));
      setBankReference("");
      setNote("");
      reload();
    } catch {
      setError(t("frontend.settlement.error"));
    } finally {
      setBusy(false);
    }
  };

  const reverse = async (settlementId: string, reason: string) => {
    setBusy(true);
    try {
      await adminService.reverseSettlement({ settlementId, reason });
      setMessage(t("frontend.settlement.reversedMessage"));
      resource.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-4 border-t border-border pt-5">
      <div>
        <h2 className="text-section text-text">{t("frontend.settlement.title")}</h2>
        <p className="mt-1 text-small text-text-muted">{t("frontend.settlement.description")}</p>
      </div>
      <AdminState resource={resource}>
        {(data, reload) => {
          const current = data.businesses.find((item) => item.businessId === businessId);
          return (
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-small text-text-muted">
                {t("frontend.settlement.business")}
                <select aria-label={t("frontend.settlement.business")} className="ui-field w-full" value={businessId} onChange={(event) => setSelectedBusinessId(event.target.value)}>
                  {data.businesses.map((item) => <option key={item.businessId} value={item.businessId}>{item.businessName}</option>)}
                </select>
              </label>
              {!current ? <EmptyState message={t("admin.common.empty")} /> : (
                <>
                  <div className="rounded-lg border border-border bg-surface p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-body font-bold text-text">{t("frontend.settlement.eligible")}</h3>
                      <span className="text-small font-bold text-success">{formatNumber(current.eligibleTotal)} {t("common.currency")}</span>
                    </div>
                    {current.eligibleRows.length === 0 ? <div className="mt-3"><EmptyState message={t("frontend.settlement.noEligible")} /></div> : (
                      <div className="mt-3 flex flex-col gap-3">
                        <Button size="sm" variant="soft" onClick={() => updateBookingIds(bookingIds.length === groups.length ? [] : groups)}>
                          {bookingIds.length === groups.length ? t("common.cancel") : t("frontend.settlement.selectAll")}
                        </Button>
                        <div className="flex flex-col gap-2">
                          {groups.map((bookingId) => {
                            const rows = current.eligibleRows.filter((row) => row.bookingId === bookingId);
                            const status: BookingStatus = rows[0]?.bookingStatus ?? "completed";
                            return (
                              <label key={bookingId} className="flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-small text-text">
                                <input
                                  type="checkbox"
                                  checked={bookingIds.includes(bookingId)}
                                  onChange={() => updateBookingIds((currentIds) => currentIds.includes(bookingId)
                                    ? currentIds.filter((id) => id !== bookingId)
                                    : [...currentIds, bookingId])}
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block font-bold">{t("frontend.settlement.bookingGroup", { id: bookingId })} · {status}</span>
                                  <span className="mt-1 block text-text-muted">
                                    {rows.map((row) => `${row.ledgerEntryId}: ${row.amount > 0 ? "+" : "−"}${formatNumber(Math.abs(row.amount))}`).join(" · ")}
                                  </span>
                                </span>
                                <span className="whitespace-nowrap font-bold">{formatNumber(rows.reduce((sum, row) => sum + row.amount, 0))}</span>
                              </label>
                            );
                          })}
                        </div>
                        <p className="text-body font-bold text-success">{t("frontend.settlement.eligibleTotal")}: {formatNumber(total)} {t("common.currency")}</p>
                      </div>
                    )}
                  </div>
                  <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-2">
                    <Input label={t("frontend.settlement.date")} type="date" value={date} onChange={(event) => setDate(event.target.value)} dir="ltr" required />
                    <Input label={t("frontend.settlement.bankReference")} value={bankReference} onChange={(event) => setBankReference(event.target.value)} required />
                    <div className="md:col-span-2"><Input label={t("frontend.settlement.note")} value={note} onChange={(event) => setNote(event.target.value)} /></div>
                  </div>
                  <p className="text-small text-text-muted">{t("frontend.settlement.externalPayment")}</p>
                  <Button onClick={() => void record(reload)} disabled={busy || !current.eligibleRows.length || bookingIds.length === 0}>
                    {busy ? t("common.loading") : t("frontend.settlement.record")}
                  </Button>
                  {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
                  {message ? <p role="status" className="text-small text-success">{message}</p> : null}
                  <div>
                    <h3 className="mb-2 text-body font-bold text-text">{t("frontend.settlement.history")}</h3>
                    <SettlementHistoryList items={current.history} onReverse={reverse} busy={busy} />
                  </div>
                </>
              )}
            </div>
          );
        }}
      </AdminState>
    </section>
  );
}
