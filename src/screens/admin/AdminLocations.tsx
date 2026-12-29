import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminBadge,
  AdminButton,
  AdminPageHeader,
  AdminTabs,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  AdminFormDrawer,
  AdminSearchableSelect,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { adminService } from "@/services";
import type { AdminLocationInput } from "@/services/types";
import type { BusinessDetail } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

type LocationKind = AdminLocationInput["kind"];
type LocationRow = {
  id: string;
  kind: LocationKind;
  name: string;
  active: boolean;
  provinceId?: string;
  cityId?: string;
};

const kindMessages: Record<LocationKind, "admin.locations.province" | "admin.locations.city" | "admin.locations.neighborhood"> = {
  province: "admin.locations.province",
  city: "admin.locations.city",
  neighborhood: "admin.locations.neighborhood",
};

interface LocationFormValues {
  kind: LocationKind;
  id: string;
  name: string;
  provinceId: string;
  cityId: string;
  active: boolean;
}

function LocationEditor({ row, kind, provinces, cities, usage, open, onOpenChange, onSaved }: {
  row?: LocationRow;
  kind: LocationKind;
  provinces: { id: string; name: string }[];
  cities: { id: string; name: string }[];
  usage: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const parentLabel = row?.kind === "city" || (!row && kind === "city")
    ? t("admin.locations.parentProvince")
    : t("admin.locations.parentCity");
  return <AdminFormDrawer<LocationFormValues>
    key={`${row ? `${row.kind}:${row.id}` : kind}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={row ? t("admin.locations.editTitle") : t("admin.locations.addTitle")}
    description={t(kindMessages[row?.kind ?? kind])}
    submitLabel={t("admin.common.save")}
    initialValues={{
      kind: row?.kind ?? kind,
      id: row?.id ?? "",
      name: row?.name ?? "",
      provinceId: row?.provinceId ?? provinces[0]?.id ?? "",
      cityId: row?.cityId ?? cities[0]?.id ?? "",
      active: row?.active ?? true,
    }}
    validate={(values) => ({
      ...(!values.name.trim() ? { name: t("admin.common.name") } : {}),
    })}
    onSubmit={async (values) => {
      try {
        await adminService.saveLocation({
          kind: values.kind,
          ...(values.id ? { id: values.id } : {}),
          name: values.name.trim(),
          provinceId: values.kind === "city" ? values.provinceId : undefined,
          cityId: values.kind === "neighborhood" ? values.cityId : undefined,
          active: values.active,
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason), { cause: reason });
      }
      showToast({ title: t("admin.common.saved"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("admin.common.name")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
    {values.kind === "city" ? <AdminSearchableSelect
      label={parentLabel}
      value={values.provinceId || null}
      options={provinces.map((item) => ({ value: item.id, label: item.name }))}
      onChange={(provinceId) => patch({ provinceId: provinceId ?? "" })}
    /> : null}
    {values.kind === "neighborhood" ? <AdminSearchableSelect
      label={parentLabel}
      value={values.cityId || null}
      options={cities.map((item) => ({ value: item.id, label: item.name }))}
      onChange={(cityId) => patch({ cityId: cityId ?? "" })}
    /> : null}
    {usage > 0 ? <p className="rounded-lg bg-admin-soft p-3 text-xs leading-6 text-admin-muted">{t("admin.locations.inUseHint")}</p> : null}
    {row ? <AdminSwitch label={t("admin.common.active")} checked={values.active} onChange={(active) => patch({ active })} /> : null}
  </div>}
  </AdminFormDrawer>;
}

export function AdminLocations() {
  const resource = useAdminData("admin-locations", () => Promise.all([
    adminService.getLocations(),
    adminService.getBusinesses(),
  ]));
  const [kind, setKind] = useState<LocationKind>("province");
  const [editing, setEditing] = useState<LocationRow>();
  const [open, setOpen] = useState(false);

  return <AdminState resource={resource}>{([data, businesses], reload) => {
    const provinceName = (id?: string) => data.provinces.find((item) => item.id === id)?.name ?? "—";
    const cityName = (id?: string) => data.cities.find((item) => item.id === id)?.name ?? "—";
    const usageOf = (row: LocationRow): number => {
      if (row.kind === "province") {
        const cityIds = new Set(data.cities.filter((city) => city.provinceId === row.id).map((city) => city.id));
        return businesses.filter((business: BusinessDetail) =>
          business.provinceId === row.id || cityIds.has(business.cityId ?? "")).length;
      }
      if (row.kind === "city") return businesses.filter((business) => business.cityId === row.id).length;
      return businesses.filter((business) => business.neighborhoodId === row.id).length;
    };
    const rows: LocationRow[] = kind === "province"
      ? data.provinces.map((item) => ({ kind, id: item.id, name: item.name, active: item.active !== false }))
      : kind === "city"
        ? data.cities.map((item) => ({ kind, id: item.id, name: item.name, active: item.active !== false, provinceId: item.provinceId }))
        : data.neighborhoods.map((item) => ({ kind, id: item.id, name: item.name, active: item.active !== false, cityId: item.cityId }));
    const parentOf = (row: LocationRow) =>
      row.kind === "city" ? provinceName(row.provinceId) : row.kind === "neighborhood" ? cityName(row.cityId) : "—";
    const columns: AdminColumn<LocationRow>[] = [
      { key: "name", label: t("admin.common.name"), value: (row) => row.name, render: (row) => <span className="font-bold">{row.name}</span> },
      {
        key: "parent",
        label: kind === "city" ? t("admin.locations.parentProvince") : kind === "neighborhood" ? t("admin.locations.parentCity") : t("admin.common.business"),
        value: (row) => parentOf(row),
        render: (row) => parentOf(row),
        hideBelowXl: kind === "province",
      },
      {
        key: "usage",
        label: t("admin.locations.usage"),
        value: (row) => usageOf(row),
        render: (row) => {
          const usage = usageOf(row);
          return usage > 0 ? <AdminBadge tone="primary">{formatNumber(usage)}</AdminBadge> : <span className="text-admin-muted">{formatNumber(0)}</span>;
        },
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (row) => row.active ? "active" : "inactive",
        render: (row) => <AdminBadge tone={row.active ? "success" : "danger"} dot>{t(row.active ? "admin.common.active" : "admin.common.inactive")}</AdminBadge>,
      },
    ];
    const openEditor = (row?: LocationRow) => { setEditing(row); setOpen(true); };
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.locations.title")]}
        title={t("admin.locations.title")}
        description={t("admin.locations.description")}
        actions={<AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("admin.locations.add")}</AdminButton>}
      />
      <AdminTabs
        label={t("admin.locations.title")}
        value={kind}
        onChange={(id) => setKind(id as LocationKind)}
        items={[
          { id: "province", label: t("admin.locations.province"), count: data.provinces.length },
          { id: "city", label: t("admin.locations.city"), count: data.cities.length },
          { id: "neighborhood", label: t("admin.locations.neighborhood"), count: data.neighborhoods.length },
        ]}
      />
      <DataTable<LocationRow>
        title={t(kindMessages[kind])}
        rows={rows}
        columns={columns}
        pageSize={10}
        prefix={`loc-${kind}-`}
        mobileCards
        search={(row) => `${row.name} ${parentOf(row)}`}
        filters={[{
          key: "status",
          label: t("admin.common.status"),
          value: (row) => row.active ? "active" : "inactive",
          options: [
            { value: "active", label: t("admin.common.active") },
            { value: "inactive", label: t("admin.common.inactive") },
          ],
        }]}
        actions={(row) => [{ label: t("admin.common.edit"), icon: IconEdit, run: () => openEditor(row) }]}
      />
      <LocationEditor
        row={editing}
        kind={kind}
        provinces={data.provinces}
        cities={data.cities}
        usage={editing ? usageOf(editing) : 0}
        open={open}
        onOpenChange={setOpen}
        onSaved={() => { setOpen(false); reload(); }}
      />
    </div>;
  }}</AdminState>;
}
