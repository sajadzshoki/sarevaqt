import { useEffect, useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Dialog } from "@/components/base/Dialog";
import { ErrorState } from "@/components/base/ErrorState";
import { Input } from "@/components/base/Input";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { SettlementHistoryList } from "@/components/settlement/SettlementHistoryList";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import {
  formatCardNumber,
  formatIban,
  isValidCardNumber,
  isValidIban,
  maskDestination,
  normalizeCardNumber,
  normalizeIban,
} from "@/lib/payoutAccount";
import { businessManagementService } from "@/services";
import type { PayoutMethod, SettlementData } from "@/types/models";

function SettlementRequestForm({
  businessId,
  eligibleTotal,
  onDone,
  onCancel,
}: {
  businessId: string;
  eligibleTotal: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [method, setMethod] = useState<PayoutMethod>("card");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = method === "card" ? isValidCardNumber(value) : isValidIban(value);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await businessManagementService.requestSettlement(businessId, { method, destination: value });
      onDone();
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(
        code === "settlement:invalid_destination"
          ? t(method === "card" ? "frontend.settlement.invalidCard" : "frontend.settlement.invalidIban")
          : code === "settlement:request_pending"
            ? t("frontend.settlement.pendingRequest")
            : t("frontend.settlement.error"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2" role="group" aria-label={t("frontend.settlement.requestTitle")}>
        <Button type="button" variant={method === "card" ? "primary" : "soft"} size="sm" onClick={() => { setMethod("card"); setError(""); }}>
          {t("frontend.settlement.methodCard")}
        </Button>
        <Button type="button" variant={method === "iban" ? "primary" : "soft"} size="sm" onClick={() => { setMethod("iban"); setError(""); }}>
          {t("frontend.settlement.methodIban")}
        </Button>
      </div>
      {method === "card" ? (
        <Input
          label={t("frontend.settlement.cardNumber")}
          value={formatCardNumber(value)}
          onChange={(event) => setValue(normalizeCardNumber(event.target.value))}
          dir="ltr"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="6037 9912 3456 7893"
          error={value ? (valid ? undefined : t("frontend.settlement.invalidCard")) : undefined}
        />
      ) : (
        <Input
          label={t("frontend.settlement.ibanNumber")}
          value={value ? formatIban(value) : value}
          onChange={(event) => setValue(normalizeIban(event.target.value))}
          dir="ltr"
          autoComplete="off"
          placeholder="IR04 0580 0000 0123 4567 8901 2"
          error={value ? (valid ? undefined : t("frontend.settlement.invalidIban")) : undefined}
        />
      )}
      <p className="flex items-center justify-between gap-2 text-body">
        <span className="text-text-muted">{t("frontend.settlement.eligibleTotal")}</span>
        <span className="font-bold text-text">{formatNumber(eligibleTotal)} {t("common.currency")}</span>
      </p>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      <div className="flex gap-2">
        <Button onClick={() => void submit()} disabled={!valid || busy}>
          {busy ? t("common.loading") : t("frontend.settlement.requestButton")}
        </Button>
        <Button variant="soft" onClick={onCancel}>{t("common.cancel")}</Button>
      </div>
    </div>
  );
}

/**
 * Owner settlement status + payout request (D143): the eligible total, a
 * «ثبت درخواست تسویه» action (card or IBAN destination required), the open
 * request while it waits for the admin payment, and the settled history.
 */
export function BusinessSettlementHistory({ businessId }: { businessId: string }) {
  const [data, setData] = useState<SettlementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [requestOpen, setRequestOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return businessManagementService.getSettlements(businessId);
      })
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [businessId, revision]);

  if (loading && !data) return <div aria-busy="true" className="grid gap-2"><Skeleton className="h-20 w-full rounded-lg" /></div>;
  if (error || !data) return <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />;

  const pending = data.pendingRequest;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-section text-text">{t("frontend.settlement.history")}</h2>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-small text-text-muted">{t("frontend.settlement.eligibleTotal")}</span>
          <span className="text-body font-bold text-text">{formatNumber(data.eligibleTotal)} {t("common.currency")}</span>
        </div>
        {pending ? (
          <div className="flex flex-col gap-2 rounded-md border border-border bg-surface-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="warning">{t("frontend.settlement.pendingRequest")}</StatusBadge>
              <span className="text-small font-bold text-text">{formatNumber(pending.amount)} {t("common.currency")}</span>
            </div>
            <p className="flex items-center justify-between gap-2 text-small text-text-muted">
              <span>{t(pending.method === "card" ? "frontend.settlement.cardNumber" : "frontend.settlement.ibanNumber")}</span>
              <span dir="ltr" className="font-bold text-text">{maskDestination(pending.method, pending.destination)}</span>
            </p>
            <p className="text-small text-text-muted">{formatJalaliDayMonth(pending.createdAt)}</p>
          </div>
        ) : (
          <Button
            onClick={() => { setSubmitted(false); setRequestOpen(true); }}
            disabled={data.eligibleTotal <= 0}
          >
            {t("frontend.settlement.requestButton")}
          </Button>
        )}
        {submitted ? <p role="status" className="text-small text-success">{t("frontend.settlement.submitted")}</p> : null}
      </Card>
      <SettlementHistoryList items={data.history} />
      <Dialog
        open={requestOpen}
        onOpenChange={setRequestOpen}
        title={t("frontend.settlement.requestTitle")}
        description={t("frontend.settlement.requestNote")}
      >
        {requestOpen ? (
          <SettlementRequestForm
            businessId={businessId}
            eligibleTotal={data.eligibleTotal}
            onDone={() => {
              setRequestOpen(false);
              setSubmitted(true);
              setRevision((value) => value + 1);
            }}
            onCancel={() => setRequestOpen(false)}
          />
        ) : null}
      </Dialog>
    </section>
  );
}
