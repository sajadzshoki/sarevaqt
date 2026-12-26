import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { AdminUser, BusinessDetail, City, Role } from "@/types/models";

function roleLabel(role: Role): string {
  if (role === "business") return t("admin.users.roleBusiness");
  if (role === "staff") return t("admin.users.roleStaff");
  if (role === "admin") return t("admin.users.roleAdmin");
  return t("admin.users.roleCustomer");
}

function UserRow({ user, cities, businesses, onSaved }: { user: AdminUser; cities: City[]; businesses: BusinessDetail[]; onSaved: () => void }) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [role, setRole] = useState<Role>(user.role === "guest" ? "customer" : user.role);
  const [cityId, setCityId] = useState(user.cityId);
  const [businessId, setBusinessId] = useState(user.businessId ?? "");
  const [active, setActive] = useState(user.active !== false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      await adminService.updateUser(user.id, { name, phone, role, cityId, businessId: businessId || null, active });
      setMessage(t("admin.common.saved"));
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
      <AdminCell><Input label={t("admin.users.phone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" /></AdminCell>
      <AdminCell>
        <select aria-label={t("admin.common.role")} className="ui-field w-full" value={role} onChange={(event) => setRole(event.target.value as Role)}>
          {(["customer", "business", "staff", "admin"] as Role[]).map((item) => <option key={item} value={item}>{roleLabel(item)}</option>)}
        </select>
      </AdminCell>
      <AdminCell>
        <select aria-label={t("admin.common.city")} className="ui-field w-full" value={cityId} onChange={(event) => setCityId(event.target.value)}>
          {cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
        </select>
      </AdminCell>
      <AdminCell>
        <select aria-label={t("admin.users.business")} className="ui-field w-full" value={businessId} onChange={(event) => setBusinessId(event.target.value)}>
          <option value="">—</option>
          {businesses.map((business) => <option key={business.id} value={business.id}>{business.name}</option>)}
        </select>
      </AdminCell>
      <AdminCell>
        <label className="flex items-center gap-2 text-small text-text">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          {t("admin.common.active")}
        </label>
      </AdminCell>
      <AdminCell>
        <div className="flex flex-col gap-2">
          <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.common.save")}</Button>
          {message ? <p role="status" className="text-success">{message}</p> : null}
          {error ? <p role="alert" className="text-danger">{t("admin.common.error")}</p> : null}
        </div>
      </AdminCell>
    </tr>
  );
}

export function AdminUsers() {
  const resource = useAdminData("users", () => Promise.all([
    adminService.getUsers(),
    adminService.getLocations(),
    adminService.getBusinesses(),
  ]));
  return (
    <AdminSection title={t("admin.users.title")} description={t("admin.users.description")}>
      <AdminState resource={resource} isEmpty={([users]) => users.length === 0}>
        {([users, locations, businesses], reload) => (
          <AdminTable headers={[t("admin.common.name"), t("admin.users.phone"), t("admin.common.role"), t("admin.common.city"), t("admin.users.business"), t("admin.common.active"), t("admin.common.actions")]}>
            {users.map((user) => <UserRow key={user.id} user={user} cities={locations.cities} businesses={businesses} onSaved={reload} />)}
          </AdminTable>
        )}
      </AdminState>
    </AdminSection>
  );
}
