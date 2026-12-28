import { IconClock, IconX } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { t } from "@/i18n";
import type { BusinessDetail } from "@/types/models";
import businessPendingImage from "@/assets/media/empty-state/business-pending.png";

/** Owner-only approval state; never render operational panels for a locked business. */
export function BusinessApprovalStatus({ business }: { business: Pick<BusinessDetail, "id" | "name" | "status" | "rejectionReason"> }) {
  const navigate = useNavigate();
  const status = business.status ?? "approved";
  const rejected = status === "rejected";
  return (
    <Card className="flex flex-col gap-4 p-5" data-business-approval-status>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-surface-2 text-primary">
          {rejected ? <IconX className="icon-lg" aria-hidden="true" /> : <IconClock className="icon-lg" aria-hidden="true" />}
        </span>
        <div>
          <h1 className="text-section text-text">{business.name}</h1>
          <p className="text-small text-text-muted">{t("frontend.business.approvalHint")}</p>
        </div>
      </div>
      {status === "pending" ? (
        <img
          src={businessPendingImage}
          alt=""
          width={720}
          height={480}
          loading="lazy"
          decoding="async"
          className="h-auto w-full max-w-64 self-center"
        />
      ) : null}
      <StatusBadge tone={rejected ? "danger" : status === "approved" ? "success" : "info"} dot>
        {t(`manage.status.${status}`)}
      </StatusBadge>
      {rejected && business.rejectionReason ? (
        <div role="alert" className="rounded-md border border-danger bg-danger-bg p-3 text-small text-danger">
          <strong>{t("frontend.business.rejectionReason")}: </strong>{business.rejectionReason}
        </div>
      ) : null}
      {rejected ? (
        <Button onClick={() => navigate(`/business/${encodeURIComponent(business.id)}/manage/settings`)}>
          {t("frontend.business.editResubmit")}
        </Button>
      ) : null}
    </Card>
  );
}
