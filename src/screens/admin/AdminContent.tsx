import { IconEdit, IconRefresh } from "@tabler/icons-react";
import { Navigate, useNavigate, useParams } from "react-router";
import { AdminBadge, AdminButton, AdminPageHeader } from "@/components/admin/AdminPrimitives";
import { AdminFormDrawer, AdminTextInput } from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { Markdown } from "@/components/base/Markdown";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate } from "@/lib/format";
import { adminService } from "@/services";
import type { ContentPage, ContentSlug } from "@/types/models";

const slugs: ContentSlug[] = ["about", "terms", "privacy"];

function ContentEditor({ page, onDone }: { page: ContentPage; onDone: () => void }) {
  return <AdminFormDrawer
    key={page.id}
    open
    onOpenChange={(open) => { if (!open) onDone(); }}
    title={t("content.editPage", { title: page.title })}
    description={t("content.markdownHint")}
    initialValues={{ id: page.id, title: page.title, markdown: page.markdown }}
    validate={(values) => ({
      ...(!values.title.trim() ? { title: t("content.titleRequired") } : {}),
      ...(!values.markdown.trim() ? { markdown: t("content.markdownRequired") } : {}),
    })}
    onSubmit={async (values) => {
      await adminService.saveContentPage({ id: values.id, title: values.title.trim(), markdown: values.markdown });
      onDone();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("content.pageTitle")} value={values.title} onChange={(title) => patch({ title })} error={errors.title} required />
    <label className="flex flex-col gap-2 text-xs font-medium text-text-muted">
      <span>{t("content.markdown")}</span>
      <textarea aria-label={t("content.markdown")} placeholder={t("content.markdownPlaceholder")} value={values.markdown} onChange={(event) => patch({ markdown: event.target.value })} rows={18} className="admin-field min-h-72 resize-y font-mono leading-6" dir="rtl" />
      {errors.markdown ? <span role="alert" className="text-xs text-danger">{errors.markdown}</span> : null}
    </label>
  </div>}
  </AdminFormDrawer>;
}

export function AdminContent() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const resource = useAdminData("admin-content-pages", () => adminService.getContentPages());
  const selected = slug && slugs.includes(slug as ContentSlug)
    ? resource.data?.find((page) => page.slug === slug)
    : undefined;

  return <AdminState resource={resource}>{(pages, reload) => {
    if (slug && !slugs.includes(slug as ContentSlug)) return <Navigate to="/admin/content" replace />;
    if (slug && !selected) return <Navigate to="/admin/content" replace />;
    const columns: AdminColumn<ContentPage>[] = [
      { key: "title", label: t("content.pageTitle"), value: (page) => page.title },
      { key: "slug", label: t("content.slug"), value: (page) => page.slug, render: (page) => <AdminBadge tone="neutral">{page.slug}</AdminBadge> },
      { key: "updatedAt", label: t("content.updatedAt"), value: (page) => page.updatedAt, render: (page) => formatJalaliDate(page.updatedAt) },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("content.adminGroup"), selected?.title ?? t("content.adminTitle")]}
        title={selected ? selected.title : t("content.adminTitle")}
        description={t("content.adminDescription")}
        actions={selected
          ? <AdminButton tone="soft" onClick={() => navigate("/admin/content")}>{t("common.back")}</AdminButton>
          : <AdminButton tone="soft" onClick={reload}><IconRefresh className="icon-sm" />{t("content.refresh")}</AdminButton>}
      />
      {selected ? <ContentEditor page={selected} onDone={() => { reload(); navigate("/admin/content"); }} /> : <DataTable<ContentPage>
        title={t("content.adminTitle")}
        rows={pages}
        columns={columns}
        pageSize={10}
        search={(page) => `${page.title} ${page.slug}`}
        actions={(page) => [{ label: t("content.edit"), icon: IconEdit, run: () => navigate(`/admin/content/${page.slug}`) }]}
        detail={(page) => <Markdown source={page.markdown} className="text-text" />}
        detailTitle={(page) => page.title}
      />}
    </div>;
  }}</AdminState>;
}
