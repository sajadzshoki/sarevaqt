import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { PageHeader } from "@/components/profile/PageHeader";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { campaignService, type CampaignOffer } from "@/services";

function offerError(reason: unknown): string {
  const code = reason instanceof Error ? reason.message : "";
  if (code.includes("limit_reached")) return t("offers.limitReached");
  if (code.includes("not_eligible")) return t("offers.notEligible");
  if (code.includes("inactive")) return t("offers.inactive");
  if (code.includes("forbidden") || code.includes("authentication")) return t("offers.loginRequired");
  return t("offers.error");
}

function OfferCard({
  offer,
  busy,
  onRedeem,
}: {
  offer: CampaignOffer;
  busy: boolean;
  onRedeem: (offer: CampaignOffer) => void;
}) {
  const status = offer.redeemed
    ? { label: t("offers.redeemed"), tone: "info" as const }
    : !offer.eligible
      ? { label: t("offers.notEligible"), tone: "danger" as const }
      : offer.remaining === 0
        ? { label: t("offers.limitReached"), tone: "danger" as const }
        : { label: t("offers.eligible"), tone: "success" as const };
  const actionLabel = offer.redeemed
    ? t("offers.redeemed")
    : !offer.eligible
      ? t("offers.notEligible")
      : offer.remaining === 0
        ? t("offers.limitReached")
        : busy ? t("offers.redeeming") : t("offers.redeem");
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-section text-text">{offer.title}</h2>
          <p className="mt-1 text-small text-text-muted">
            {t("offers.used", { count: formatNumber(offer.usedCount) })} · {t("offers.remaining", { count: formatNumber(offer.remaining) })}
          </p>
        </div>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <Button block onClick={() => onRedeem(offer)} disabled={!offer.canRedeem || busy}>
        {actionLabel}
      </Button>
    </Card>
  );
}

export function OffersScreen() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState<CampaignOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return campaignService.listAvailable();
      })
      .then((items) => { if (active) setOffers(items); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  const redeem = async (offer: CampaignOffer) => {
    setBusyId(offer.id);
    setMessage("");
    setActionError("");
    try {
      await campaignService.redeem(offer.id);
      setMessage(t("offers.success"));
      setRevision((value) => value + 1);
    } catch (reason) {
      setActionError(offerError(reason));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="flex flex-col gap-4 px-4 pb-nav">
      <PageHeader title={t("offers.title")} description={t("offers.description")} onBack={() => navigate("/profile")} />
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {actionError ? <p role="alert" className="text-small text-danger">{actionError}</p> : null}
      {loading ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="grid gap-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : error ? (
        <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />
      ) : offers.length === 0 ? (
        <EmptyState message={t("offers.empty")} />
      ) : (
        <ul className="grid gap-3">
          {offers.map((offer) => <li key={offer.id}><OfferCard offer={offer} busy={busyId === offer.id} onRedeem={(item) => void redeem(item)} /></li>)}
        </ul>
      )}
    </main>
  );
}
