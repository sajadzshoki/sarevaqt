import { IconBellPlus, IconMail } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminBadge,
  AdminButton,
  AdminPageHeader,
  AdminPanel,
  useAdminToast,
  type AdminTone,
} from "@/components/admin/AdminPrimitives";
import {
  AdminField,
  AdminFormDrawer,
  AdminSearchableSelect,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDate, formatNumber, formatTime } from "@/lib/format";
import {
  notificationDefinitions,
  notificationText,
  type NotificationItem,
  type NotificationKind,
} from "@/lib/notifications";
import { adminService } from "@/services";
import type { AdminUser } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

const kindMessages: Record<NotificationKind, MessageKey> = {
  "booking.created": "admin.notifications.kindBookingCreated",
  "booking.status_changed": "admin.notifications.kindBookingStatus",
  "business.status_changed": "admin.notifications.kindBusinessStatus",
  "business.category_change_requested": "admin.notifications.kindCategoryChange",
  "staff.invitation": "admin.notifications.kindStaffInvitation",
  announcement: "admin.notifications.kindAnnouncement",
};

const kindTones: Record<NotificationKind, AdminTone> = {
  "booking.created": "primary",
  "booking.status_changed": "info",
  "business.status_changed": "warning",
  "business.category_change_requested": "warning",
  "staff.invitation": "success",
  announcement: "danger",
};

interface TemplateRow {
  kind: NotificationKind;
  templateTitle: string;
  recipients: MessageKey;
}

const templateRows: TemplateRow[] = [
  {
    kind: "booking.created",
    templateTitle: t(notificationDefinitions["booking.created"].titleKey),
    recipients: "admin.notifications.recipientsBooking",
  },
  {
    kind: "booking.status_changed",
    templateTitle: t(notificationDefinitions["booking.status_changed"].titleKey),
    recipients: "admin.notifications.recipientsBooking",
  },
  {
    kind: "business.status_changed",
    templateTitle: t("notifications.businessStatusTitle"),
    recipients: "admin.notifications.recipientsBusiness",
  },
  {
    kind: "business.category_change_requested",
    templateTitle: t("notifications.categoryChangeTitle"),
    recipients: "admin.notifications.recipientsAdmins",
  },
  {
    kind: "staff.invitation",
    templateTitle: t("notifications.staffInvitationTitle"),
    recipients: "admin.notifications.recipientsStaff",
  },
  {
    kind: "announcement",
    templateTitle: t("admin.notifications.kindAnnouncement"),
    recipients: "admin.notifications.recipientsAnnouncement",
  },
];

interface AnnouncementValues {
  title: string;
  body: string;
  audience: string;
  userId: string;
}

function AnnouncementEditor({ users, open, onOpenChange, onSaved }: {
  users: AdminUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const customers = users.filter((user) => user.role === "customer" && user.active !== false);
  return <AdminFormDrawer<AnnouncementValues>
    key={`announcement-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={t("admin.notifications.sendTitle")}
    description={t("admin.notifications.description")}
    submitLabel={t("admin.notifications.send")}
    initialValues={{ title: "", body: "", audience: "all", userId: "" }}
    validate={(values) => ({
      ...(!values.title.trim() ? { title: t("admin.notifications.titleLabel") } : {}),
      ...(!values.body.trim() ? { body: t("admin.notifications.bodyLabel") } : {}),
      ...(values.audience === "one" && !values.userId ? { userId: t("admin.notifications.audienceOne") } : {}),
    })}
    onSubmit={async (values) => {
      try {
        await adminService.sendAnnouncement({
          title: values.title.trim(),
          body: values.body.trim(),
          ...(values.audience === "one" ? { userId: values.userId } : {}),
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason), { cause: reason });
      }
      showToast({ title: t("admin.notifications.sentToast"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("admin.notifications.titleLabel")} value={values.title} onChange={(title) => patch({ title })} error={errors.title} required />
    <AdminField label={t("admin.notifications.bodyLabel")} error={errors.body} container="div">
      <textarea
        aria-label={t("admin.notifications.bodyLabel")}
        value={values.body}
        onChange={(event) => patch({ body: event.target.value })}
        rows={4}
        className="admin-field resize-y leading-6"
      />
    </AdminField>
    <AdminSearchableSelect
      label={t("admin.notifications.audience")}
      value={values.audience}
      options={[
        { value: "all", label: `${t("admin.notifications.audienceAll")} (${formatNumber(customers.length)})` },
        { value: "one", label: t("admin.notifications.audienceOne") },
      ]}
      onChange={(audience) => patch({ audience: audience ?? "all" })}
    />
    {values.audience === "one" ? <AdminSearchableSelect
      label={t("admin.notifications.audienceOne")}
      value={values.userId || null}
      options={customers.map((user) => ({ value: user.id, label: `${user.name || user.phone} · ${user.phone}` }))}
      onChange={(userId) => patch({ userId: userId ?? "" })}
      error={errors.userId}
    /> : null}
  </div>}
  </AdminFormDrawer>;
}

type HistoryRow = NotificationItem & { recipientName: string };

function NotificationDetail({
  row,
  content,
  onChanged,
}: {
  row: HistoryRow;
  content: { title: string; description: string };
  onChanged: () => void;
}) {
  const { showToast } = useAdminToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = row.kind === "business.category_change_requested"
    && row.categoryChangeStatus === "pending"
    && Boolean(row.categoryChangeRequestId);

  const review = async (approve: boolean) => {
    if (!row.categoryChangeRequestId) return;
    setBusy(true);
    try {
      if (approve) await adminService.approveCategoryChange(row.categoryChangeRequestId);
      else await adminService.rejectCategoryChange(row.categoryChangeRequestId, reason);
      showToast({
        title: t(approve ? "admin.notifications.categoryChangeApproved" : "admin.notifications.categoryChangeRejected"),
        tone: "success",
      });
      window.dispatchEvent(new CustomEvent("sarvaght:notifications-change"));
      onChanged();
    } catch (error) {
      showToast({ title: adminErrorMessage(error), tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  return <div className="flex flex-col gap-3">
    <div className="flex flex-wrap items-center gap-2">
      <AdminBadge tone={kindTones[row.kind]}>{t(kindMessages[row.kind])}</AdminBadge>
      <AdminBadge tone={row.read ? "neutral" : "warning"} dot>{t(row.read ? "notifications.read" : "notifications.unread")}</AdminBadge>
      <span className="ms-auto text-xs text-admin-muted">{formatJalaliDate(row.createdAt)} · {formatTime(row.createdAt)}</span>
    </div>
    <p className="text-base font-extrabold">{content.title}</p>
    <p className="whitespace-pre-line text-sm leading-7">{content.description}</p>
    <p className="text-xs text-admin-muted">{t("admin.notifications.audience")}: {row.recipientName}</p>
    {row.businessName ? <p className="text-xs text-admin-muted">{t("admin.common.business")}: {row.businessName}</p> : null}
    {row.reason ? <p className="text-xs text-admin-muted">{t("admin.notifications.rejectionReason")}: {row.reason}</p> : null}
    {pending ? <div className="flex flex-col gap-3 border-t border-admin-line pt-3">
      <AdminTextInput
        label={t("admin.notifications.rejectionReason")}
        value={reason}
        onChange={setReason}
      />
      <div className="flex flex-wrap gap-2">
        <AdminButton disabled={busy} onClick={() => void review(true)}>{t("admin.notifications.approveCategoryChange")}</AdminButton>
        <AdminButton tone="danger" disabled={busy || !reason.trim()} onClick={() => void review(false)}>{t("admin.notifications.rejectCategoryChange")}</AdminButton>
      </div>
    </div> : null}
  </div>;
}

export function AdminNotifications() {
  const resource = useAdminData("admin-notifications", async () => {
    const [items, users] = await Promise.all([adminService.getNotifications(), adminService.getUsers()]);
    return { items, users };
  });
  const [open, setOpen] = useState(false);

  return <AdminState resource={resource}>{({ items, users }, reload) => {
    const recipientName = (userId: string) => {
      const user = users.find((item) => item.id === userId);
      return user ? `${user.name || user.phone} · ${user.phone}` : userId;
    };
    const rows: HistoryRow[] = items.map((item) => ({ ...item, recipientName: recipientName(item.recipientUserId) }));
    const columns: AdminColumn<HistoryRow>[] = [
      {
        key: "createdAt",
        label: t("admin.common.date"),
        value: (row) => formatJalaliDate(row.createdAt),
        sortValue: (row) => row.createdAt,
        render: (row) => <span>{formatJalaliDate(row.createdAt)}<span className="block text-caption text-admin-muted">{formatTime(row.createdAt)}</span></span>,
      },
      {
        key: "recipient",
        label: t("admin.notifications.audience"),
        value: (row) => row.recipientName,
        render: (row) => <span className="font-bold">{row.recipientName}</span>,
      },
      {
        key: "kind",
        label: t("admin.notifications.templatesTitle"),
        value: (row) => t(kindMessages[row.kind]),
        render: (row) => <AdminBadge tone={kindTones[row.kind]}>{t(kindMessages[row.kind])}</AdminBadge>,
      },
      {
        key: "title",
        label: t("admin.notifications.titleLabel"),
        value: (row) => notificationText(row).title,
        render: (row) => <span className="block max-w-72 truncate font-bold">{notificationText(row).title}</span>,
        hideBelowXl: true,
      },
      {
        key: "read",
        label: t("admin.common.status"),
        value: (row) => row.read ? "read" : "unread",
        render: (row) => <AdminBadge tone={row.read ? "neutral" : "warning"} dot>
          {t(row.read ? "notifications.read" : "notifications.unread")}
        </AdminBadge>,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.notifications.title")]}
        title={t("admin.notifications.title")}
        description={t("admin.notifications.description")}
        actions={<AdminButton onClick={() => setOpen(true)}><IconBellPlus className="icon-sm" />{t("admin.notifications.send")}</AdminButton>}
      />
      <AdminPanel className="p-4">
        <h2 className="flex items-center gap-2 pb-1 text-sm font-extrabold"><IconMail className="icon-md text-admin-primary" />{t("admin.notifications.templatesTitle")}</h2>
        <ul className="divide-y divide-admin-line">
          {templateRows.map((row) => <li key={row.kind} className="flex flex-wrap items-center gap-3 py-3">
            <AdminBadge tone={kindTones[row.kind]}>{t(kindMessages[row.kind])}</AdminBadge>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold">{row.templateTitle}</span>
              <span className="block text-caption text-admin-muted">{t("admin.notifications.audience")}: {t(row.recipients)}</span>
            </span>
          </li>)}
        </ul>
      </AdminPanel>
      <DataTable<HistoryRow>
        title={t("admin.notifications.historyTitle")}
        rows={rows}
        columns={columns}
        pageSize={10}
        prefix="ntf-"
        mobileCards
        search={(row) => `${row.recipientName} ${notificationText(row).title} ${notificationText(row).description} ${row.businessName}`}
        filters={[
          {
            key: "kind",
            label: t("admin.notifications.templatesTitle"),
            value: (row) => row.kind,
            options: (Object.keys(kindMessages) as NotificationKind[]).map((kind) => ({ value: kind, label: t(kindMessages[kind]) })),
          },
          {
            key: "read",
            label: t("admin.common.status"),
            value: (row) => row.read ? "read" : "unread",
            options: [
              { value: "unread", label: t("notifications.unread") },
              { value: "read", label: t("notifications.read") },
            ],
          },
        ]}
        detail={(row) => {
          const content = notificationText(row);
          return <NotificationDetail row={row} content={content} onChanged={reload} />;
        }}
        detailTitle={(row) => notificationText(row).title}
      />
      <AnnouncementEditor users={users} open={open} onOpenChange={setOpen} onSaved={() => { setOpen(false); reload(); }} />
    </div>;
  }}</AdminState>;
}
