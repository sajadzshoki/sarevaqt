import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { AdminBadge, AdminButton, AdminPageHeader } from "@/components/admin/AdminPrimitives";
import {
  AdminField,
  AdminFormDrawer,
  AdminSearchableSelect,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { categoryImageUrl } from "@/lib/categoryArtwork";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { adminService } from "@/services";
import type { Category, CategoryIcon } from "@/types/models";

const icons: CategoryIcon[] = ["grid", "barbell", "scissors", "heart", "car"];

function iconLabel(icon: CategoryIcon): string {
  if (icon === "barbell") return t("admin.categories.iconBarbell");
  if (icon === "scissors") return t("admin.categories.iconScissors");
  if (icon === "heart") return t("admin.categories.iconHeart");
  if (icon === "car") return t("admin.categories.iconCar");
  return t("admin.categories.iconGrid");
}

function CategoryImageInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [error, setError] = useState("");
  const choose = (file?: File) => {
    if (!file) return;
    if (file.type !== "image/png") { setError(t("categoryAdmin.pngRequired")); return; }
    const reader = new FileReader();
    reader.onload = () => { onChange(String(reader.result)); setError(""); };
    reader.readAsDataURL(file);
  };
  return <AdminField label={label} error={error || undefined} container="div">
    <div className="flex items-center gap-3">
      <img src={mediaUrl(value)} alt="" className="size-12 shrink-0 rounded-md bg-surface-2 object-contain" />
      <label className="cursor-pointer text-small font-bold text-primary">
        {t("categoryAdmin.change")}
        <input type="file" accept="image/png" aria-label={label} className="sr-only" onChange={(event) => choose(event.target.files?.[0])} />
      </label>
    </div>
  </AdminField>;
}

interface CategoryValues {
  id: string;
  name: string;
  icon: CategoryIcon;
  imageUrl: string;
  sortOrder: string;
  showOnHome: boolean;
  active: boolean;
}

function CategoryEditor({ category, nextSortOrder, open, onOpenChange, onSaved }: {
  category?: Category;
  nextSortOrder: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  return <AdminFormDrawer<CategoryValues>
    key={`${category?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={category ? t("admin.categories.edit") : t("categoryAdmin.add")}
    description={t("admin.categories.description")}
    submitLabel={t("categoryAdmin.save")}
    initialValues={{
      id: category?.id ?? "",
      name: category?.name ?? "",
      icon: category?.icon ?? "grid",
      imageUrl: category?.imageUrl ?? categoryImageUrl(category?.icon ?? "grid"),
      sortOrder: String(category?.sortOrder ?? nextSortOrder),
      showOnHome: category?.showOnHome ?? true,
      active: category?.active !== false,
    }}
    validate={(values) => ({
      ...(!values.name.trim() ? { name: t("admin.categories.nameRequired") } : {}),
      ...(!Number.isInteger(Number(values.sortOrder)) || Number(values.sortOrder) < 0 ? { sortOrder: t("categoryAdmin.sortOrderRequired") } : {}),
    })}
    onSubmit={async (values) => {
      await adminService.saveCategory({
        ...(values.id ? { id: values.id } : {}),
        name: values.name.trim(), icon: values.icon, imageUrl: values.imageUrl,
        sortOrder: Number(values.sortOrder), showOnHome: values.showOnHome, active: values.active,
      });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("admin.common.name")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
    <AdminSearchableSelect label={t("admin.categories.icon")} value={values.icon} options={icons.map((icon) => ({ value: icon, label: iconLabel(icon) }))} onChange={(icon) => patch({ icon: icon as CategoryIcon })} />
    <CategoryImageInput label={t("categoryAdmin.image")} value={values.imageUrl} onChange={(imageUrl) => patch({ imageUrl })} />
    <AdminTextInput label={t("categoryAdmin.sortOrder")} type="number" min={0} value={values.sortOrder} onChange={(sortOrder) => patch({ sortOrder })} error={errors.sortOrder} required />
    <AdminSwitch label={t("categoryAdmin.showOnHome")} checked={values.showOnHome} onChange={(showOnHome) => patch({ showOnHome })} />
    <AdminSwitch label={t("admin.common.active")} checked={values.active} onChange={(active) => patch({ active })} />
  </div>}
  </AdminFormDrawer>;
}

export function AdminCategories() {
  const resource = useAdminData("categories", () => adminService.getCategories());
  const [editing, setEditing] = useState<Category>();
  const [open, setOpen] = useState(false);
  const openEditor = (category?: Category) => { setEditing(category); setOpen(true); };

  return <AdminState resource={resource}>{(items, reload) => {
    const columns: AdminColumn<Category>[] = [
      { key: "name", label: t("admin.common.name"), value: (category) => category.name, render: (category) => <span className="font-bold">{category.name}</span> },
      { key: "image", label: t("categoryAdmin.image"), value: (category) => category.name, render: (category) => <img src={mediaUrl(category.imageUrl ?? categoryImageUrl(category.icon))} alt="" className="size-10 rounded-md bg-surface-2 object-contain" /> },
      { key: "sortOrder", label: t("categoryAdmin.sortOrder"), value: (category) => category.sortOrder ?? 0, render: (category) => formatNumber(category.sortOrder ?? 0) },
      { key: "showOnHome", label: t("categoryAdmin.showOnHome"), value: (category) => category.showOnHome === false ? "no" : "yes", render: (category) => <AdminBadge tone={category.showOnHome === false ? "neutral" : "success"}>{category.showOnHome === false ? t("categoryAdmin.homeHidden") : t("categoryAdmin.home")}</AdminBadge> },
      { key: "active", label: t("admin.common.status"), value: (category) => category.active === false ? "no" : "yes", render: (category) => <AdminBadge tone={category.active === false ? "neutral" : "success"}>{category.active === false ? t("admin.common.inactive") : t("admin.common.active")}</AdminBadge> },
    ];
    const nextSortOrder = Math.max(0, ...items.map((category) => category.sortOrder ?? 0)) + 1;
    return <div className="flex flex-col gap-5">
      <AdminPageHeader breadcrumb={[t("admin.categories.title")]} title={t("admin.categories.title")} description={t("admin.categories.description")} actions={<AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("categoryAdmin.add")}</AdminButton>} />
      <DataTable<Category>
        title={t("admin.categories.title")} rows={items} columns={columns} pageSize={10} mobileCards
        search={(category) => category.name}
        filters={[{ key: "home", label: t("categoryAdmin.showOnHome"), value: (category) => category.showOnHome === false ? "no" : "yes", options: [{ value: "yes", label: t("categoryAdmin.home") }, { value: "no", label: t("categoryAdmin.homeHidden") }] }]}
        actions={(category) => [{ label: t("admin.common.edit"), icon: IconEdit, run: () => openEditor(category) }]}
      />
      <CategoryEditor category={editing} nextSortOrder={nextSortOrder} open={open} onOpenChange={setOpen} onSaved={() => { setOpen(false); reload(); }} />
    </div>;
  }}</AdminState>;
}
