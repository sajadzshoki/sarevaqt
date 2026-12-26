import { IconEdit } from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { AdminBadge, AdminButton, AdminPageHeader } from "@/components/admin/AdminPrimitives";
import { AdminFormDrawer, AdminSwitch, AdminTextInput } from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { FeedbackCategory } from "@/types/models";

interface CategoryValues { id: string; name: string; active: boolean }

function CategoryEditor({ category, open, onOpenChange, onSaved }: { category?: FeedbackCategory; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  return <AdminFormDrawer<CategoryValues>
    key={`${category?.id ?? "new"}-${open}`} open={open} onOpenChange={onOpenChange}
    title={t("feedback.editCategory")} description={t("feedback.categoriesDescription")}
    initialValues={{ id: category?.id ?? "", name: category?.name ?? "", active: category?.active ?? true }}
    validate={(values) => ({ ...(!values.name.trim() ? { name: t("feedback.categoryRequired") } : {}) })}
    onSubmit={async (values) => { await adminService.saveFeedbackCategory({ id: values.id, name: values.name.trim(), active: values.active }); onSaved(); }}
  >{(values, patch, errors) => <div className="grid gap-4"><AdminTextInput label={t("feedback.category")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required /><AdminSwitch label={t("feedback.active")} checked={values.active} onChange={(active) => patch({ active })} /></div>}
  </AdminFormDrawer>;
}

export function AdminFeedbackCategories() {
  const resource = useAdminData("admin-feedback-categories", () => adminService.getFeedbackCategories());
  const navigate = useNavigate();
  const [editing, setEditing] = useState<FeedbackCategory>();
  const [open, setOpen] = useState(false);
  return <AdminState resource={resource}>{(categories, reload) => {
    const columns: AdminColumn<FeedbackCategory>[] = [
      { key: "name", label: t("feedback.category"), value: (category) => category.name },
      { key: "active", label: t("feedback.active"), value: (category) => category.active ? "yes" : "no", render: (category) => <AdminBadge tone={category.active ? "success" : "neutral"}>{category.active ? t("feedback.active") : t("feedback.inactive")}</AdminBadge> },
    ];
    return <div className="flex flex-col gap-5"><AdminPageHeader breadcrumb={[t("feedback.adminTitle"), t("feedback.categoriesTitle")]} title={t("feedback.categoriesTitle")} description={t("feedback.categoriesDescription")} actions={<AdminButton tone="soft" onClick={() => navigate("/admin/feedback")}>{t("common.back")}</AdminButton>} />
      <DataTable<FeedbackCategory> title={t("feedback.categoriesTitle")} rows={categories} columns={columns} pageSize={10} mobileCards search={(category) => category.name} actions={(category) => [{ label: t("content.edit"), icon: IconEdit, run: () => { setEditing(category); setOpen(true); } }]} />
      <CategoryEditor category={editing} open={open} onOpenChange={setOpen} onSaved={() => { setOpen(false); reload(); }} />
    </div>;
  }}</AdminState>;
}
