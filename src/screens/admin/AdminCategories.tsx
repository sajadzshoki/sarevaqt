import { useState } from "react";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { categoryImageUrl } from "@/lib/categoryArtwork";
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
    if (file.type !== "image/png") { setError("فقط PNG شفاف مجاز است."); return; }
    const reader = new FileReader();
    reader.onload = () => { onChange(String(reader.result)); setError(""); };
    reader.readAsDataURL(file);
  };
  return (
    <div className="flex min-w-44 items-center gap-2">
      <img src={mediaUrl(value)} alt="" className="size-12 shrink-0 rounded-md bg-surface-2 object-contain" />
      <div>
        <label className="cursor-pointer text-small font-bold text-primary">
          {t("admin.categories.image")}
          <input type="file" accept="image/png" aria-label={label} className="sr-only" onChange={(event) => choose(event.target.files?.[0])} />
        </label>
        {error ? <p role="alert" className="mt-1 text-xs text-danger">{error}</p> : null}
      </div>
    </div>
  );
}

function CategoryRow({ category, onSaved }: { category: Category; onSaved: () => void }) {
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState<CategoryIcon>(category.icon);
  const [imageUrl, setImageUrl] = useState(category.imageUrl ?? categoryImageUrl(category.icon));
  const [active, setActive] = useState(category.active !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      await adminService.saveCategory({ id: category.id, name, icon, imageUrl, active });
      onSaved();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr>
      <AdminCell><Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} /></AdminCell>
      <AdminCell>
        <select aria-label={t("admin.categories.icon")} className="ui-field w-full" value={icon} onChange={(event) => setIcon(event.target.value as CategoryIcon)}>
          {icons.map((item) => <option key={item} value={item}>{iconLabel(item)}</option>)}
        </select>
      </AdminCell>
      <AdminCell><CategoryImageInput label={`${t("admin.categories.image")} — ${category.name}`} value={imageUrl} onChange={setImageUrl} /></AdminCell>
      <AdminCell><label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />{t("admin.common.active")}</label></AdminCell>
      <AdminCell>
        <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.common.save")}</Button>
        {error ? <p role="alert" className="mt-2 text-danger">{t("admin.common.error")}</p> : null}
      </AdminCell>
    </tr>
  );
}

export function AdminCategories() {
  const resource = useAdminData("categories", () => adminService.getCategories());
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<CategoryIcon>("grid");
  const [imageUrl, setImageUrl] = useState(categoryImageUrl("grid"));
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(false);

  const add = async (reload: () => void) => {
    setAdding(true);
    setError(false);
    try {
      await adminService.saveCategory({ name, icon, imageUrl });
      setName("");
      reload();
    } catch {
      setError(true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AdminSection title={t("admin.categories.title")} description={t("admin.categories.description")}>
      <AdminState resource={resource} isEmpty={(items) => items.length === 0}>
        {(items, reload) => (
          <>
            <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-4">
              <Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} />
              <select aria-label={t("admin.categories.icon")} className="ui-field" value={icon} onChange={(event) => setIcon(event.target.value as CategoryIcon)}>
                {icons.map((item) => <option key={item} value={item}>{iconLabel(item)}</option>)}
              </select>
              <CategoryImageInput label={t("admin.categories.image")} value={imageUrl} onChange={setImageUrl} />
              <Button onClick={() => void add(reload)} disabled={adding || !name.trim()}>{adding ? t("common.loading") : t("admin.categories.add")}</Button>
              {error ? <p role="alert" className="text-danger">{t("admin.common.error")}</p> : null}
            </div>
            <AdminTable headers={[t("admin.common.name"), t("admin.categories.icon"), t("admin.categories.image"), t("admin.common.status"), t("admin.common.actions")]}>
              {items.map((category) => <CategoryRow key={category.id} category={category} onSaved={reload} />)}
            </AdminTable>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
