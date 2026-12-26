import { IconEdit, IconSettings } from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { AdminBadge, AdminButton, AdminPageHeader, type AdminTone } from "@/components/admin/AdminPrimitives";
import { AdminFormDrawer, AdminSearchableSelect } from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDate } from "@/lib/format";
import { adminService } from "@/services";
import type { FeedbackItem, FeedbackStatus } from "@/types/models";

const statusMessages: Record<FeedbackStatus, MessageKey> = { new: "feedback.statusNew", reviewed: "feedback.statusReviewed", done: "feedback.statusDone" };
const statusTones: Record<FeedbackStatus, AdminTone> = { new: "primary", reviewed: "info", done: "success" };
const statusOptions = (["new", "reviewed", "done"] as FeedbackStatus[]).map((status) => ({ value: status, label: t(statusMessages[status]) }));

interface FeedbackValues { status: FeedbackStatus; internalNote: string }

function FeedbackEditor({ item, open, onOpenChange, onSaved }: { item?: FeedbackItem; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  return <AdminFormDrawer<FeedbackValues>
    key={`${item?.id ?? "new"}-${open}`} open={open} onOpenChange={onOpenChange}
    title={t("feedback.detail")} description={item?.userName} submitLabel={t("feedback.save")}
    initialValues={{ status: item?.status ?? "new", internalNote: item?.internalNote ?? "" }}
    onSubmit={async (values) => { if (!item) return; await adminService.updateFeedback(item.id, { status: values.status, internalNote: values.internalNote }); onSaved(); }}
  >{(values, patch) => <div className="grid gap-4"><AdminSearchableSelect label={t("feedback.status")} value={values.status} options={statusOptions} onChange={(status) => patch({ status: status as FeedbackStatus })} /><label className="flex flex-col gap-2 text-xs font-medium text-text-muted"><span>{t("feedback.internalNote")}</span><textarea aria-label={t("feedback.internalNote")} placeholder={t("feedback.adminNotePlaceholder")} value={values.internalNote} onChange={(event) => patch({ internalNote: event.target.value })} rows={7} className="admin-field resize-y leading-6" />{<span className="text-xs">{t("feedback.internalNoteHint")}</span>}</label></div>}
  </AdminFormDrawer>;
}

export function AdminFeedback() {
  const resource = useAdminData("admin-feedback", () => Promise.all([adminService.getFeedback(), adminService.getFeedbackCategories()]));
  const navigate = useNavigate();
  const [editing, setEditing] = useState<FeedbackItem>();
  const [open, setOpen] = useState(false);
  return <AdminState resource={resource}>{([items, categories], reload) => {
    const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id;
    const columns: AdminColumn<FeedbackItem>[] = [
      { key: "user", label: t("feedback.user"), value: (item) => item.userName, render: (item) => <div><p className="font-bold">{item.userName}</p><p className="mt-1 text-xs text-text-muted" dir="ltr">{item.userPhone}</p></div> },
      { key: "category", label: t("feedback.category"), value: (item) => categoryName(item.categoryId) },
      { key: "description", label: t("feedback.descriptionLabel"), value: (item) => item.description, render: (item) => <span className="block max-w-72 truncate">{item.description}</span> },
      { key: "status", label: t("feedback.status"), value: (item) => item.status, render: (item) => <div className="flex items-center gap-2"><AdminBadge tone={statusTones[item.status]} dot>{t(statusMessages[item.status])}</AdminBadge>{item.status === "new" ? <AdminBadge tone="warning">{t("feedback.newBadge")}</AdminBadge> : null}</div> },
      { key: "createdAt", label: t("feedback.createdAt"), value: (item) => item.createdAt, render: (item) => formatJalaliDate(item.createdAt) },
    ];
    return <div className="flex flex-col gap-5"><AdminPageHeader breadcrumb={[t("feedback.adminTitle")]} title={t("feedback.adminTitle")} description={t("feedback.adminDescription")} actions={<AdminButton tone="soft" onClick={() => navigate("/admin/feedback-categories")}><IconSettings className="icon-sm" />{t("feedback.categoriesTitle")}</AdminButton>} />
      <DataTable<FeedbackItem>
        title={t("feedback.adminTitle")} rows={items} columns={columns} pageSize={10} mobileCards search={(item) => `${item.userName} ${item.userPhone} ${item.description} ${categoryName(item.categoryId)}`}
        filters={[
          { key: "category", label: t("feedback.category"), value: (item) => item.categoryId, options: categories.map((category) => ({ value: category.id, label: category.name })) },
          { key: "status", label: t("feedback.status"), value: (item) => item.status, options: statusOptions },
        ]}
        actions={(item) => [{ label: t("content.edit"), icon: IconEdit, run: () => { setEditing(item); setOpen(true); } }]}
        detail={(item) => <div className="flex flex-col gap-4"><div><p className="text-xs font-bold text-text-muted">{t("feedback.descriptionLabel")}</p><p className="mt-2 whitespace-pre-line text-sm leading-6">{item.description}</p></div><div><p className="text-xs font-bold text-text-muted">{t("feedback.internalNote")}</p><p className="mt-2 whitespace-pre-line text-sm leading-6">{item.internalNote || "—"}</p></div><p className="text-xs text-text-muted">{formatJalaliDate(item.createdAt)}</p></div>}
        detailTitle={(item) => `${item.userName} · ${categoryName(item.categoryId)}`}
      />
      <FeedbackEditor item={editing} open={open} onOpenChange={setOpen} onSaved={() => { setOpen(false); reload(); }} />
    </div>;
  }}</AdminState>;
}
