import { IconEdit, IconExternalLink, IconPlus, IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { AdminBadge, AdminButton, AdminPageHeader } from "@/components/admin/AdminPrimitives";
import { AdminFormDrawer, AdminSearchableSelect, AdminSwitch, AdminTextInput } from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { Markdown } from "@/components/base/Markdown";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { AppVersion, StorePlatform } from "@/types/models";

interface VersionFormValues {
  id: string;
  versionCode: string;
  versionName: string;
  releaseNotesMarkdown: string;
  platform: StorePlatform;
  storeUrl: string;
  mandatory: boolean;
  published: boolean;
}

const platformOptions = [
  { value: "myket", label: t("versions.storeMyket") },
  { value: "bazaar", label: t("versions.storeBazaar") },
];

function VersionEditor({ version, open, onOpenChange, onSaved }: {
  version?: AppVersion;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const initial: VersionFormValues = {
    id: version?.id ?? "",
    versionCode: String(version?.versionCode ?? 1),
    versionName: version?.versionName ?? "",
    releaseNotesMarkdown: version?.releaseNotesMarkdown ?? "",
    platform: version?.platform ?? "myket",
    storeUrl: version?.storeUrl ?? "https://myket.ir/app/ir.sarevaqt.app",
    mandatory: version?.mandatory ?? false,
    published: version?.published ?? true,
  };
  return <AdminFormDrawer<VersionFormValues>
    key={`${version?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={version ? t("versions.edit") : t("versions.add")}
    description={t("versions.description")}
    initialValues={initial}
    wide
    validate={(values) => ({
      ...(!Number.isInteger(Number(values.versionCode)) || Number(values.versionCode) <= 0 ? { versionCode: t("versions.invalidCode") } : {}),
      ...(!values.versionName.trim() ? { versionName: t("versions.versionNameRequired") } : {}),
      ...(!values.releaseNotesMarkdown.trim() ? { releaseNotesMarkdown: t("versions.notesRequired") } : {}),
      ...(!values.storeUrl.startsWith("https://") ? { storeUrl: t("versions.storeUrlRequired") } : {}),
    })}
    onSubmit={async (values) => {
      await adminService.saveAppVersion({
        ...(values.id ? { id: values.id } : {}),
        versionCode: Number(values.versionCode), versionName: values.versionName.trim(),
        releaseNotesMarkdown: values.releaseNotesMarkdown, platform: values.platform,
        storeUrl: values.storeUrl.trim(), mandatory: values.mandatory, published: values.published,
      });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4 md:grid-cols-2">
    <AdminTextInput label={t("versions.versionCode")} type="number" min={1} value={values.versionCode} onChange={(versionCode) => patch({ versionCode })} error={errors.versionCode} dir="ltr" required />
    <AdminTextInput label={t("versions.versionName")} value={values.versionName} onChange={(versionName) => patch({ versionName })} error={errors.versionName} required />
    <AdminSearchableSelect label={t("versions.platform")} value={values.platform} options={platformOptions} onChange={(platform) => patch({ platform: platform as StorePlatform })} />
    <div className="md:col-span-2"><AdminTextInput label={t("versions.storeLink")} value={values.storeUrl} onChange={(storeUrl) => patch({ storeUrl })} error={errors.storeUrl} dir="ltr" required /></div>
    <label className="flex flex-col gap-2 text-xs font-medium text-text-muted md:col-span-2"><span>{t("versions.releaseNotes")}</span><textarea aria-label={t("versions.releaseNotes")} placeholder={t("versions.releaseNotesPlaceholder")} value={values.releaseNotesMarkdown} onChange={(event) => patch({ releaseNotesMarkdown: event.target.value })} rows={8} className="admin-field min-h-32 resize-y font-mono leading-6" />{errors.releaseNotesMarkdown ? <span role="alert" className="text-xs text-danger">{errors.releaseNotesMarkdown}</span> : null}</label>
    <AdminSwitch label={t("versions.mandatory")} checked={values.mandatory} onChange={(mandatory) => patch({ mandatory })} description={t("versions.mandatoryNote")} />
    <AdminSwitch label={t("versions.published")} checked={values.published} onChange={(published) => patch({ published })} />
  </div>}
  </AdminFormDrawer>;
}

export function AdminAppVersions() {
  const resource = useAdminData("admin-app-versions", () => adminService.getAppVersions());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AppVersion>();
  const openEdit = (version?: AppVersion) => { setEditing(version); setFormOpen(true); };

  return <AdminState resource={resource}>{(versions, reload) => {
    const columns: AdminColumn<AppVersion>[] = [
      { key: "versionCode", label: t("versions.versionCode"), value: (version) => version.versionCode, render: (version) => <span dir="ltr">{version.versionCode}</span> },
      { key: "versionName", label: t("versions.versionName"), value: (version) => version.versionName },
      { key: "platform", label: t("versions.platform"), value: (version) => version.platform, render: (version) => <AdminBadge tone="info">{version.platform === "myket" ? t("versions.storeMyket") : t("versions.storeBazaar")}</AdminBadge> },
      { key: "mandatory", label: t("versions.mandatory"), value: (version) => version.mandatory ? "yes" : "no", render: (version) => <AdminBadge tone={version.mandatory ? "danger" : "neutral"}>{version.mandatory ? t("versions.mandatory") : t("versions.optional")}</AdminBadge> },
      { key: "published", label: t("versions.published"), value: (version) => version.published ? "yes" : "no", render: (version) => <AdminBadge tone={version.published ? "success" : "neutral"}>{version.published ? t("versions.published") : t("versions.unpublished")}</AdminBadge> },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader breadcrumb={[t("versions.title")]} title={t("versions.title")} description={t("versions.description")} actions={<><AdminButton tone="soft" onClick={reload}><IconRefresh className="icon-sm" />{t("content.refresh")}</AdminButton><AdminButton onClick={() => openEdit()}><IconPlus className="icon-sm" />{t("versions.add")}</AdminButton></>} />
      <DataTable<AppVersion>
        title={t("versions.title")} rows={versions} columns={columns} pageSize={10} mobileCards
        search={(version) => `${version.versionName} ${version.versionCode} ${version.platform}`}
        actions={(version) => [{ label: t("versions.edit"), icon: IconEdit, run: () => openEdit(version) }]}
        detail={(version) => <div className="flex flex-col gap-4"><Markdown source={version.releaseNotesMarkdown} className="text-text" /><a href={version.storeUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-2 text-sm text-primary"><IconExternalLink className="icon-sm" />{t("versions.storeLink")}</a></div>}
        detailTitle={(version) => `${version.versionName} · ${version.versionCode}`}
      />
      <VersionEditor version={editing} open={formOpen} onOpenChange={setFormOpen} onSaved={() => { setFormOpen(false); reload(); }} />
    </div>;
  }}</AdminState>;
}
