import { IconCircleCheck, IconCopy, IconGift, IconShare } from "@tabler/icons-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { PageHeader } from "@/components/base/PageHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { normalizeReferralCode, referralSharePayload } from "@/lib/referral";
import { copyText, shareBusiness } from "@/lib/share";
import { referralService, type MyReferralInvite } from "@/services";
import inviteGiftImage from "@/assets/media/illustrations/invite-gift.webp";

const applyErrorKeys: Record<string, MessageKey> = {
  invalid_code: "referral.errInvalid",
  self_referral: "referral.errSelf",
  already_referred: "referral.errAlready",
  too_late: "referral.errTooLate",
};

/** «دعوت از دوستان» (REF-1/2, D137/D138): my code, copy/share, reward progress, entered-code form and invitees (names only). */
export function InviteScreen() {
  const navigate = useNavigate();
  const [invite, setInvite] = useState<MyReferralInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [codeDraft, setCodeDraft] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setInvite(await Promise.resolve(referralService.getMine()));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve(referralService.getMine())
      .then((value) => {
        if (active) {
          setInvite(value);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const copyCode = async (code: string) => {
    try {
      await copyText(code);
      setNotice(t("referral.copied"));
    } catch {
      setNotice("");
    }
  };

  const shareCode = async (code: string) => {
    const result = await shareBusiness(referralSharePayload(code));
    if (result === "copied") setNotice(t("referral.copied"));
  };

  const applyCode = async (event: FormEvent) => {
    event.preventDefault();
    setApplyBusy(true);
    setApplyError("");
    setNotice("");
    try {
      const result = await Promise.resolve(referralService.applyCode(codeDraft));
      if (result.ok) {
        setCodeDraft("");
        setNotice(t("referral.applySuccess"));
        await load();
      } else {
        setApplyError(t(applyErrorKeys[result.reason ?? "invalid_code"] ?? "referral.errInvalid"));
      }
    } catch {
      setApplyError(t("referral.errLogin"));
    } finally {
      setApplyBusy(false);
    }
  };

  const reachedMax = invite !== null
    && invite.maxCouponsPerUser > 0
    && invite.coupons.length >= invite.maxCouponsPerUser;

  return (
    <main className="flex flex-col px-4 pb-nav">
      <PageHeader title={t("referral.title")} onBack={() => navigate("/profile")} />
      <img src={inviteGiftImage} alt="" aria-hidden="true" className="mx-auto mt-2 w-full max-w-80" />
      <p className="pt-3 text-center text-body font-bold text-text">{t("referral.subtitle")}</p>

      {loading ? (
        <div className="flex flex-col gap-5 pt-5">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : failed || !invite ? (
        <div className="pt-5">
          <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          <section className="flex flex-col items-center gap-3 border-b border-border py-5 text-center">
            <h2 className="text-section text-text">{t("referral.myCode")}</h2>
            <p dir="ltr" className="text-figure tracking-widest text-text">{invite.code}</p>
            {notice ? <p role="status" className="text-small font-bold text-success">{notice}</p> : null}
            <div className="flex w-full gap-2">
              <Button variant="soft" block iconStart={<IconCopy className="icon-md" aria-hidden="true" />} onClick={() => void copyCode(invite.code)}>
                {t("referral.copy")}
              </Button>
              <Button block iconStart={<IconShare className="icon-md" aria-hidden="true" />} onClick={() => void shareCode(invite.code)}>
                {t("common.share")}
              </Button>
            </div>
          </section>

          <section className="flex flex-col gap-3 border-b border-border py-5">
            <h2 className="text-section text-text">{t("referral.progressLabel")}</h2>
            {!invite.rewardsEnabled ? (
              <p className="text-small text-text-muted">{t("referral.rewardsOff")}</p>
            ) : !invite.rewardsEligible ? (
              <p className="text-small text-text-muted">{t("referral.ownerNoReward")}</p>
            ) : reachedMax ? (
              <p role="status" className="flex items-center gap-2 text-body font-bold text-success">
                <IconCircleCheck className="icon-md shrink-0" aria-hidden="true" />
                {t("referral.progressComplete")}
              </p>
            ) : (
              <>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={invite.requiredInvites}
                  aria-valuenow={Math.min(invite.qualifiedCount, invite.requiredInvites)}
                  className="h-2 overflow-hidden rounded-full bg-surface-2"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-motion"
                    style={{ width: `${invite.requiredInvites > 0 ? Math.min(100, (invite.qualifiedCount / invite.requiredInvites) * 100) : 0}%` }}
                  />
                </div>
                <p className="text-small text-text-muted">
                  {t("referral.progressText", {
                    qualified: formatNumber(invite.qualifiedCount),
                    required: formatNumber(invite.requiredInvites),
                  })}
                </p>
              </>
            )}
            {invite.coupons.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {invite.coupons.map((coupon) => (
                  <li key={coupon.id} className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-3 py-2">
                    <span className="min-w-0">
                      <span className="block text-body font-bold text-text">
                        {t("referral.couponAvailable", { percent: formatNumber(coupon.discountPercent) })}
                      </span>
                      <span className="block text-small text-text-muted">
                        {coupon.maxDiscountAmount != null
                          ? t("referral.couponCap", { amount: formatNumber(coupon.maxDiscountAmount) })
                          : formatJalaliDayMonth(coupon.issuedAt)}
                      </span>
                    </span>
                    {coupon.status === "used" ? (
                      <StatusBadge tone="info">{t("referral.couponUsed")}</StatusBadge>
                    ) : coupon.restoredAt ? (
                      <StatusBadge tone="warning">{t("referral.couponRestored")}</StatusBadge>
                    ) : (
                      <StatusBadge tone="success">{t("referral.couponReady")}</StatusBadge>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {invite.referrer ? (
            <div className="border-b border-border py-5">
              <p className="rounded-md bg-success-bg p-3 text-center text-small font-bold text-success">
                {t("referral.referredBy", { name: invite.referrer.name || invite.referrer.code })}
              </p>
            </div>
          ) : invite.canEnterCode ? (
            <section className="flex flex-col gap-3 border-b border-border py-5">
              <h2 className="text-section text-text">{t("referral.enterCodeTitle")}</h2>
              <p className="text-small text-text-muted">{t("referral.enterCodeHint")}</p>
              <form className="flex flex-col gap-3" onSubmit={(event) => void applyCode(event)}>
                <Input
                  label={t("referral.enterCodePlaceholder")}
                  placeholder={t("referral.enterCodePlaceholder")}
                  value={codeDraft}
                  onChange={(event) => {
                    setCodeDraft(normalizeReferralCode(event.target.value).replace(/[^A-Z0-9]/g, "").slice(0, 5));
                    setApplyError("");
                  }}
                  dir="ltr"
                  autoComplete="off"
                  error={applyError || undefined}
                />
                <Button type="submit" block disabled={applyBusy || codeDraft.length === 0}>
                  {applyBusy ? t("common.loading") : t("referral.apply")}
                </Button>
              </form>
            </section>
          ) : (
            <div className="border-b border-border py-5">
              <p className="rounded-md bg-surface-2 p-3 text-center text-small text-text-muted">
                {t("referral.errTooLate")}
              </p>
            </div>
          )}

          <section className="flex flex-col gap-2 pt-5" aria-label={t("referral.invitedTitle")}>
            <h2 className="px-1 text-section text-text">{t("referral.invitedTitle")}</h2>
            {invite.invited.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {invite.invited.map((person) => (
                  <li key={person.userId}>
                    <ListRow
                      leading={(
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2">
                          <IconGift className="icon-lg text-primary" aria-hidden="true" />
                        </span>
                      )}
                      title={person.name || t("referral.inviteeFallback")}
                      subtitle={formatJalaliDayMonth(person.createdAt)}
                      trailing={(
                        <StatusBadge tone={person.status === "qualified" ? "success" : "info"}>
                          {t(person.status === "qualified" ? "referral.statusQualified" : "referral.statusRegistered")}
                        </StatusBadge>
                      )}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState message={t("referral.emptyInvited")} />
            )}
          </section>
        </>
      )}
    </main>
  );
}
