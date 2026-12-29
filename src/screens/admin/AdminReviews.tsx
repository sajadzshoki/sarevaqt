import { IconEye, IconEyeOff, IconStar } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminAvatar,
  AdminBadge,
  AdminConfirmDialog,
  AdminPageHeader,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import { AdminField } from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { adminService } from "@/services";
import type { AdminReview } from "@/services/types";
import { adminErrorMessage } from "./adminErrors";

function Stars({ rating }: { rating: number }) {
  return <span className="flex items-center gap-0.5" aria-label={t("admin.common.xOfY", { first: formatNumber(rating), second: formatNumber(5) })}>
    {Array.from({ length: 5 }, (_, index) => (
      <IconStar
        key={index}
        className={index < rating ? "icon-sm text-admin-orange" : "icon-sm text-admin-line"}
        style={{ fill: index < rating ? "currentColor" : "none" }}
      />
    ))}
  </span>;
}

export function AdminReviews() {
  const { showToast } = useAdminToast();
  const resource = useAdminData("admin-reviews", () => adminService.getReviews());
  const [pending, setPending] = useState<{ rows: AdminReview[]; hidden: boolean } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const confirm = async (reload: () => void) => {
    if (!pending) return;
    if (pending.hidden && !reason.trim()) {
      showToast({ title: t("admin.errors.review_reason_required"), tone: "danger" });
      return;
    }
    setBusy(true);
    try {
      for (const row of pending.rows) {
        await adminService.setReviewHidden(row.id, pending.hidden, reason.trim() || undefined);
      }
      showToast({
        title: t(pending.hidden ? "admin.reviews.hiddenToast" : "admin.reviews.restoredToast"),
        tone: "success",
      });
      setPending(null);
      setReason("");
      reload();
    } catch (reasonError) {
      showToast({ title: adminErrorMessage(reasonError), tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  return <AdminState resource={resource}>{(reviews, reload) => {
    const businessOptions = [...new Map(reviews.map((row) => [row.businessId, row.businessName])).entries()]
      .map(([value, label]) => ({ value, label }));
    const columns: AdminColumn<AdminReview>[] = [
      {
        key: "customer",
        label: t("admin.bookings.customer"),
        value: (row) => row.customerName,
        render: (row) => <span className="flex items-center gap-2.5">
          <AdminAvatar name={row.customerName} id={row.customerId ?? row.id} />
          <span className="font-bold">{row.customerName}</span>
        </span>,
      },
      { key: "business", label: t("admin.common.business"), value: (row) => row.businessName, render: (row) => <span className="font-bold">{row.businessName}</span> },
      {
        key: "rating",
        label: t("admin.bookings.service"),
        value: (row) => row.rating,
        render: (row) => <Stars rating={row.rating} />,
      },
      {
        key: "text",
        label: t("admin.reviews.title"),
        value: (row) => row.text,
        render: (row) => <span className="block max-w-72 truncate">{row.text}</span>,
        hideBelowXl: true,
      },
      {
        key: "createdAt",
        label: t("admin.common.date"),
        value: (row) => formatJalaliDate(row.createdAt),
        sortValue: (row) => row.createdAt,
        render: (row) => formatJalaliDate(row.createdAt),
        hideBelowXl: true,
      },
      {
        key: "visibility",
        label: t("admin.common.status"),
        value: (row) => row.hidden ? "hidden" : "visible",
        render: (row) => <AdminBadge tone={row.hidden ? "danger" : "success"} dot>
          {t(row.hidden ? "admin.reviews.hidden" : "admin.reviews.visible")}
        </AdminBadge>,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.reviews.title")]}
        title={t("admin.reviews.title")}
        description={t("admin.reviews.description")}
      />
      <DataTable<AdminReview>
        title={t("admin.reviews.title")}
        rows={reviews}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(row) => `${row.customerName} ${row.businessName} ${row.text}`}
        filters={[
          {
            key: "visibility",
            label: t("admin.common.status"),
            value: (row) => row.hidden ? "hidden" : "visible",
            options: [
              { value: "visible", label: t("admin.reviews.visible") },
              { value: "hidden", label: t("admin.reviews.hidden") },
            ],
          },
          {
            key: "business",
            label: t("admin.common.business"),
            value: (row) => row.businessId,
            options: businessOptions,
          },
          {
            key: "rating",
            label: t("admin.bookings.service"),
            value: (row) => String(row.rating),
            options: [5, 4, 3, 2, 1].map((rating) => ({ value: String(rating), label: t("admin.common.xOfY", { first: formatNumber(rating), second: formatNumber(5) }) })),
          },
        ]}
        actions={(row) => row.hidden
          ? [{ label: t("admin.reviews.restore"), icon: IconEye, run: () => { setPending({ rows: [row], hidden: false }); setReason(""); } }]
          : [{ label: t("admin.reviews.hide"), icon: IconEyeOff, danger: true, run: () => { setPending({ rows: [row], hidden: true }); setReason(""); } }]}
        bulkActions={(rows) => (!rows.some((row) => row.hidden)
          ? [{ label: t("admin.reviews.bulkHide"), icon: IconEyeOff, danger: true, run: () => { setPending({ rows, hidden: true }); setReason(""); } }]
          : [])}
        detail={(row) => <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <AdminAvatar name={row.customerName} id={row.customerId ?? row.id} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-extrabold">{row.customerName}</span>
              <span className="block text-xs text-admin-muted">{row.businessName} · {formatJalaliDate(row.createdAt)}</span>
            </span>
            <Stars rating={row.rating} />
          </div>
          <p className="whitespace-pre-line text-sm leading-7">{row.text}</p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-admin-muted">
            <AdminBadge tone={row.hidden ? "danger" : "success"} dot>
              {t(row.hidden ? "admin.reviews.hidden" : "admin.reviews.visible")}
            </AdminBadge>
            <span>{t(row.source === "booking" ? "admin.reviews.sourceBooking" : "admin.reviews.sourceManual")}</span>
            {row.bookingId ? <span dir="ltr" className="font-mono text-caption">{row.bookingId}</span> : null}
          </p>
          {row.hidden && row.hiddenReason ? <p className="rounded-lg bg-admin-soft p-3 text-xs leading-6">
            {t("admin.reviews.reasonLabel")}: {row.hiddenReason}
          </p> : null}
        </div>}
        detailTitle={(row) => `${row.customerName} · ${row.businessName}`}
      />
      <AdminConfirmDialog
        open={pending !== null}
        onOpenChange={(next) => { if (!next) setPending(null); }}
        title={pending?.hidden ? t("admin.reviews.hide") : t("admin.reviews.restore")}
        description={pending ? `${pending.rows.length === 1 ? pending.rows[0]!.customerName : t("admin.reviews.manySelected", { count: formatNumber(pending.rows.length) })}` : ""}
        confirmLabel={pending?.hidden ? t("admin.reviews.hide") : t("admin.reviews.restore")}
        danger={pending?.hidden === true}
        busy={busy}
        onConfirm={() => void confirm(reload)}
      >
        {pending?.hidden ? <div className="mt-4">
          <AdminField label={t("admin.reviews.reasonLabel")} hint={t("admin.reviews.reasonHint")} container="div">
            <textarea
              aria-label={t("admin.reviews.reasonLabel")}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="admin-field resize-y leading-6"
            />
          </AdminField>
        </div> : <p className="mt-3 text-xs leading-6 text-admin-muted">{t("admin.reviews.hiddenNote")}</p>}
      </AdminConfirmDialog>
    </div>;
  }}</AdminState>;
}
