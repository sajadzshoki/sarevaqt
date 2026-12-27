import {
  AdminBadge,
  AdminPageHeader,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDate, formatTime } from "@/lib/format";
import { adminService } from "@/services";
import type { AdminActivityEntry } from "@/types/models";
import { sectionMessages } from "./AdminAdmins";
import type { AdminSection } from "@/services/admin/shared";

/** Read-only audit trail: actor, timestamp, section, action, subject. No edit affordances. */
export function AdminActivity() {
  const resource = useAdminData("admin-activity", () => adminService.getActivity());

  return <AdminState resource={resource}>{(entries) => {
    const sectionOptions = [...new Set(entries.map((entry) => entry.section))]
      .map((section) => ({
        value: section,
        label: sectionMessages[section as AdminSection]
          ? t(sectionMessages[section as AdminSection] as MessageKey)
          : section,
      }));
    const actorOptions = [...new Map(entries.map((entry) => [entry.actorId, entry.actorName])).entries()]
      .map(([value, label]) => ({ value, label }));
    const columns: AdminColumn<AdminActivityEntry>[] = [
      {
        key: "createdAt",
        label: t("admin.common.date"),
        value: (row) => formatJalaliDate(row.createdAt),
        sortValue: (row) => row.createdAt,
        render: (row) => <span>{formatJalaliDate(row.createdAt)}<span className="block text-[0.6875rem] text-[var(--admin-muted)]">{formatTime(row.createdAt)}</span></span>,
      },
      {
        key: "actor",
        label: t("admin.activity.actor"),
        value: (row) => row.actorName,
        render: (row) => <span><span className="block font-bold">{row.actorName}</span><span className="block text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{row.actorId}</span></span>,
      },
      {
        key: "section",
        label: t("admin.sections.activity"),
        value: (row) => sectionMessages[row.section as AdminSection] ? t(sectionMessages[row.section as AdminSection]) : row.section,
        render: (row) => <AdminBadge tone="info">
          {sectionMessages[row.section as AdminSection] ? t(sectionMessages[row.section as AdminSection]) : row.section}
        </AdminBadge>,
      },
      {
        key: "action",
        label: t("admin.activity.action"),
        value: (row) => row.action,
        render: (row) => <span className="font-mono text-[0.6875rem]" dir="ltr">{row.action}</span>,
      },
      {
        key: "subject",
        label: t("admin.activity.subject"),
        value: (row) => `${row.subjectName} ${row.subjectId}`,
        render: (row) => <span><span className="block font-bold">{row.subjectName}</span><span className="block text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{row.subjectId}</span></span>,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.activity.title")]}
        title={t("admin.activity.title")}
        description={t("admin.activity.description")}
      />
      <DataTable<AdminActivityEntry>
        title={t("admin.activity.title")}
        rows={entries}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(row) => `${row.actorName} ${row.action} ${row.subjectName} ${row.subjectId}`}
        filters={[
          {
            key: "section",
            label: t("admin.sections.activity"),
            value: (row) => row.section,
            options: sectionOptions,
          },
          {
            key: "actor",
            label: t("admin.activity.actor"),
            value: (row) => row.actorId,
            options: actorOptions,
          },
        ]}
        detail={(row) => <div className="flex flex-col gap-3 text-sm">
          <p className="flex items-center justify-between gap-3"><span className="text-[var(--admin-muted)]">{t("admin.activity.actor")}</span><strong>{row.actorName}</strong></p>
          <p className="flex items-center justify-between gap-3"><span className="text-[var(--admin-muted)]">{t("admin.common.date")}</span><span>{formatJalaliDate(row.createdAt)} · {formatTime(row.createdAt)}</span></p>
          <p className="flex items-center justify-between gap-3"><span className="text-[var(--admin-muted)]">{t("admin.activity.action")}</span><code dir="ltr" className="text-xs">{row.action}</code></p>
          <p className="flex items-center justify-between gap-3"><span className="text-[var(--admin-muted)]">{t("admin.activity.subject")}</span><strong>{row.subjectName}</strong></p>
          {row.metadata && Object.keys(row.metadata).length > 0 ? <div className="rounded-lg bg-[var(--admin-soft)] p-3">
            <p className="pb-1 text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.activity.metadata")}</p>
            {Object.entries(row.metadata).map(([key, value]) => <p key={key} className="flex items-center justify-between gap-3 py-0.5 text-xs">
              <span className="text-[var(--admin-muted)]" dir="ltr">{key}</span><span className="font-bold">{value}</span>
            </p>)}
          </div> : null}
        </div>}
        detailTitle={(row) => `${row.action} · ${row.subjectName}`}
      />
    </div>;
  }}</AdminState>;
}
