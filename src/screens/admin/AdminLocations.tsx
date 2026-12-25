import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { AdminLocationInput, AdminLocationData } from "@/services/types";

type LocationKind = AdminLocationInput["kind"];
type LocationRowData = { kind: LocationKind; id: string; name: string; active: boolean; provinceId?: string; cityId?: string };

function kindLabel(kind: LocationKind): string {
  if (kind === "province") return t("admin.locations.province");
  if (kind === "city") return t("admin.locations.city");
  return t("admin.locations.neighborhood");
}

function LocationRow({ row, data, onSaved }: { row: LocationRowData; data: AdminLocationData; onSaved: () => void }) {
  const [name, setName] = useState(row.name);
  const [active, setActive] = useState(row.active);
  const [provinceId, setProvinceId] = useState(row.provinceId ?? data.provinces[0]?.id ?? "");
  const [cityId, setCityId] = useState(row.cityId ?? data.cities[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      await adminService.saveLocation({ kind: row.kind, id: row.id, name, active, provinceId, cityId });
      onSaved();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const parent = row.kind === "city"
    ? data.provinces.find((item) => item.id === row.provinceId)?.name ?? row.provinceId
    : row.kind === "neighborhood"
      ? data.cities.find((item) => item.id === row.cityId)?.name ?? row.cityId
      : "—";

  return (
    <tr>
      <AdminCell><Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} /></AdminCell>
      <AdminCell>{kindLabel(row.kind)}</AdminCell>
      <AdminCell>
        {row.kind === "city" ? (
          <select aria-label={t("admin.locations.parentProvince")} className="ui-field w-full" value={provinceId} onChange={(event) => setProvinceId(event.target.value)}>
            {data.provinces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        ) : row.kind === "neighborhood" ? (
          <select aria-label={t("admin.locations.parentCity")} className="ui-field w-full" value={cityId} onChange={(event) => setCityId(event.target.value)}>
            {data.cities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        ) : parent}
      </AdminCell>
      <AdminCell>
        <label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />{t("admin.common.active")}</label>
      </AdminCell>
      <AdminCell>
        <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.common.save")}</Button>
        {error ? <p role="alert" className="mt-2 text-danger">{t("admin.common.error")}</p> : null}
      </AdminCell>
    </tr>
  );
}

export function AdminLocations() {
  const resource = useAdminData("locations", () => adminService.getLocations());
  const [kind, setKind] = useState<LocationKind>("province");
  const [name, setName] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(false);

  const add = async (data: AdminLocationData, reload: () => void) => {
    setAdding(true);
    setError(false);
    try {
      await adminService.saveLocation({
        kind,
        name,
        provinceId: kind === "city" ? provinceId || data.provinces[0]?.id : undefined,
        cityId: kind === "neighborhood" ? cityId || data.cities[0]?.id : undefined,
      });
      setName("");
      reload();
    } catch {
      setError(true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AdminSection title={t("admin.locations.title")} description={t("admin.locations.description")}>
      <AdminState
        resource={resource}
        isEmpty={(data) => !data.provinces.length && !data.cities.length && !data.neighborhoods.length}
      >
        {(data, reload) => {
          const rows: LocationRowData[] = [
            ...data.provinces.map((item) => ({ kind: "province" as const, id: item.id, name: item.name, active: item.active !== false })),
            ...data.cities.map((item) => ({ kind: "city" as const, id: item.id, name: item.name, active: item.active !== false, provinceId: item.provinceId })),
            ...data.neighborhoods.map((item) => ({ kind: "neighborhood" as const, id: item.id, name: item.name, active: item.active !== false, cityId: item.cityId })),
          ];
          return (
            <>
              <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-2 xl:grid-cols-4">
                <select aria-label={t("admin.locations.title")} className="ui-field" value={kind} onChange={(event) => setKind(event.target.value as LocationKind)}>
                  <option value="province">{t("admin.locations.province")}</option>
                  <option value="city">{t("admin.locations.city")}</option>
                  <option value="neighborhood">{t("admin.locations.neighborhood")}</option>
                </select>
                <Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} />
                {kind === "city" ? (
                  <select aria-label={t("admin.locations.parentProvince")} className="ui-field" value={provinceId || data.provinces[0]?.id || ""} onChange={(event) => setProvinceId(event.target.value)}>
                    {data.provinces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                ) : null}
                {kind === "neighborhood" ? (
                  <select aria-label={t("admin.locations.parentCity")} className="ui-field" value={cityId || data.cities[0]?.id || ""} onChange={(event) => setCityId(event.target.value)}>
                    {data.cities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                ) : null}
                <Button onClick={() => void add(data, reload)} disabled={adding || !name.trim()}>{adding ? t("common.loading") : t("admin.locations.add")}</Button>
                {error ? <p role="alert" className="text-danger">{t("admin.common.error")}</p> : null}
              </div>
              <AdminTable headers={[t("admin.common.name"), t("admin.locations.title"), t("admin.common.business"), t("admin.common.status"), t("admin.common.actions")]}>
                {rows.map((row) => <LocationRow key={`${row.kind}:${row.id}`} row={row} data={data} onSaved={reload} />)}
              </AdminTable>
            </>
          );
        }}
      </AdminState>
    </AdminSection>
  );
}
