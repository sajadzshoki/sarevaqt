import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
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

function CategoryRow({ category, onSaved }: { category: Category; onSaved: () => void }) {
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState<CategoryIcon>(category.icon);
  const [active, setActive] = useState(category.active !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      await adminService.saveCategory({ id: category.id, name, icon, active });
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
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(false);

  const add = async (reload: () => void) => {
    setAdding(true);
    setError(false);
    try {
      await adminService.saveCategory({ name, icon });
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
            <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-3">
              <Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} />
              <select aria-label={t("admin.categories.icon")} className="ui-field" value={icon} onChange={(event) => setIcon(event.target.value as CategoryIcon)}>
                {icons.map((item) => <option key={item} value={item}>{iconLabel(item)}</option>)}
              </select>
              <Button onClick={() => void add(reload)} disabled={adding || !name.trim()}>{adding ? t("common.loading") : t("admin.categories.add")}</Button>
              {error ? <p role="alert" className="text-danger">{t("admin.common.error")}</p> : null}
            </div>
            <AdminTable headers={[t("admin.common.name"), t("admin.categories.icon"), t("admin.common.status"), t("admin.common.actions")]}>
              {items.map((category) => <CategoryRow key={category.id} category={category} onSaved={reload} />)}
            </AdminTable>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
