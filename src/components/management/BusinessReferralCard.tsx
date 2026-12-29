import { IconCopy, IconGift, IconShare } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { referralSharePayload } from "@/lib/referral";
import { copyText, shareBusiness } from "@/lib/share";
import { referralService, type BusinessReferralInfo } from "@/services";

/**
 * Business referral code on the owner dashboard (REF-1, D137): the code,
 * copy/share and how many customers it brought. Renders nothing until the
 * service answers, so a failure never disturbs the dashboard.
 */
export function BusinessReferralCard({ businessId }: { businessId: string }) {
  const [info, setInfo] = useState<BusinessReferralInfo | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve(referralService.getForBusiness(businessId))
      .then((value) => {
        if (active) setInfo(value);
      })
      .catch(() => {
        if (active) setInfo(null);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  if (!info?.code) return null;

  const copyCode = async () => {
    try {
      await copyText(info.code);
      setNotice(t("referral.copied"));
    } catch {
      setNotice("");
    }
  };

  const shareCode = async () => {
    const result = await shareBusiness(referralSharePayload(info.code));
    if (result === "copied") setNotice(t("referral.copied"));
  };

  return (
    <Card id="business-referral-card" className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2">
          <IconGift className="icon-lg text-primary" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-section text-text">{t("referral.businessCodeTitle")}</h2>
          <p dir="ltr" className="text-start text-title font-extrabold tracking-widest text-text">{info.code}</p>
        </div>
      </div>
      <p className="text-body text-text-muted">
        {t("referral.businessCustomers", { count: formatNumber(info.referralCount) })}
      </p>
      <p className="text-small text-text-muted">
        {t("referral.businessQualified", { count: formatNumber(info.qualifiedCount) })}
      </p>
      {notice ? <p role="status" className="text-small font-bold text-success">{notice}</p> : null}
      <div className="flex gap-2">
        <Button variant="soft" block iconStart={<IconCopy className="icon-md" aria-hidden="true" />} onClick={() => void copyCode()}>
          {t("referral.copy")}
        </Button>
        <Button block iconStart={<IconShare className="icon-md" aria-hidden="true" />} onClick={() => void shareCode()}>
          {t("common.share")}
        </Button>
      </div>
    </Card>
  );
}
