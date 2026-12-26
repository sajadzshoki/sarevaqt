import { useState } from "react";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { StatusBadge } from "@/components/base/StatusBadge";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import type { SettlementHistoryItem } from "@/types/models";

interface SettlementHistoryListProps {
  items: SettlementHistoryItem[];
  onReverse?: (settlementId: string, reason: string) => void | Promise<void>;
  busy?: boolean;
}

/** Read-only history for owners; admins optionally get an append-only reversal action. */
export function SettlementHistoryList({ items, onReverse, busy = false }: SettlementHistoryListProps) {
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  if (items.length === 0) return <EmptyState message={t("frontend.settlement.historyEmpty")} />;

  const reverse = async (settlementId: string) => {
    if (!onReverse || !reason.trim()) {
      setError(t("frontend.settlement.required"));
      return;
    }
    setError("");
    try {
      await onReverse(settlementId, reason.trim());
      setReversingId(null);
      setReason("");
    } catch {
      setError(t("frontend.settlement.error"));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.settlement.id}>
            <ListRow
              title={item.settlement.id}
              subtitle={`${item.settlement.settlementDate} · ${item.settlement.bankReference} · ${formatJalaliDayMonth(item.settlement.createdAt)}`}
              leading={<StatusBadge tone={item.status === "reversed" ? "danger" : "success"}>
                {t(item.status === "reversed" ? "frontend.settlement.reversed" : "frontend.settlement.settled")}
              </StatusBadge>}
              trailing={<span className="whitespace-nowrap text-small font-bold text-success">+{formatNumber(item.settlement.amount)} {t("common.currency")}</span>}
            />
            {item.settlement.note ? <p className="px-1 text-small text-text-muted">{item.settlement.note}</p> : null}
            {item.reversal ? (
              <p className="px-1 text-small text-danger">{t("frontend.settlement.reversed")}: {item.reversal.reason}</p>
            ) : onReverse ? (
              reversingId === item.settlement.id ? (
                <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
                  <Input
                    label={t("frontend.settlement.reversalReason")}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    helperText={t("frontend.settlement.reversalHint")}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy} onClick={() => void reverse(item.settlement.id)}>
                      {busy ? t("common.loading") : t("frontend.settlement.reverse")}
                    </Button>
                    <Button size="sm" variant="soft" onClick={() => { setReversingId(null); setReason(""); setError(""); }}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="soft" onClick={() => { setReversingId(item.settlement.id); setError(""); }}>
                  {t("frontend.settlement.reverse")}
                </Button>
              )
            ) : null}
          </li>
        ))}
      </ul>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}
