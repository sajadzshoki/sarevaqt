import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useId, useRef, useState } from "react";
import {
  AdminBadge,
  AdminButton,
  AdminPageHeader,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  AdminField,
  AdminFormDrawer,
  AdminMoneyInput,
  AdminSearchableSelect,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { adminService, packageService } from "@/services";
import type { BusinessDetail, BusinessPackage, PackageDefinition, PackageLimits } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

function parseExtraLimits(text: string): PackageLimits {
  let value: unknown;
  try {
    value = JSON.parse(text.trim() || "{}");
  } catch {
    throw new Error("package:invalid_limit");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("package:invalid_limit");
  for (const item of Object.values(value)) {
    if (item !== undefined && !["number", "boolean", "string"].includes(typeof item)) {
      throw new Error("package:invalid_limit");
    }
  }
  return value as PackageLimits;
}

function withoutMaxServices(limits: PackageLimits): PackageLimits {
  const extra = { ...limits };
  delete extra.maxServices;
  return extra;
}

interface PackageFormValues {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  maxServices: string;
  features: string;
  limitsText: string;
  active: boolean;
}

function PackageEditor({ definition, open, onOpenChange, onSaved }: {
  definition?: PackageDefinition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  return <AdminFormDrawer<PackageFormValues>
    key={`${definition?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={definition ? t("admin.packages.edit") : t("admin.packages.new")}
    description={t("admin.packages.description")}
    submitLabel={definition ? t("admin.packages.save") : t("admin.packages.create")}
    initialValues={{
      id: definition?.id ?? "",
      name: definition?.name ?? "",
      price: definition?.price ?? 0,
      durationDays: definition?.durationDays ?? 30,
      maxServices: typeof definition?.limits.maxServices === "number" ? String(definition.limits.maxServices) : "",
      features: definition?.featureFlags.join(", ") ?? "",
      limitsText: JSON.stringify(withoutMaxServices(definition?.limits ?? {}), null, 2),
      active: definition?.active ?? true,
    }}
    validate={(values) => ({
      ...(!values.name.trim() ? { name: t("admin.packages.formTitle") } : {}),
      ...(!Number.isInteger(values.price) || values.price < 0 ? { price: t("admin.packages.price") } : {}),
      ...(!Number.isInteger(values.durationDays) || values.durationDays <= 0 ? { durationDays: t("admin.packages.duration") } : {}),
    })}
    onSubmit={async (values) => {
      let limits: PackageLimits;
      try {
        limits = parseExtraLimits(values.limitsText);
        if (values.maxServices.trim()) {
          const maxServices = Number(values.maxServices);
          if (!Number.isInteger(maxServices) || maxServices <= 0) throw new Error("package:invalid_limit");
          limits.maxServices = maxServices;
        }
        await packageService.save({
          ...(values.id ? { id: values.id } : {}),
          name: values.name.trim(),
          price: values.price,
          durationDays: values.durationDays,
          limits,
          featureFlags: values.features.split(/[,،]/),
          active: values.active,
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason), { cause: reason });
      }
      showToast({ title: t("admin.common.saved"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <p className="rounded-lg bg-admin-soft p-3 text-xs leading-6 text-admin-muted">{t("admin.packages.note")}</p>
    <AdminTextInput label={t("admin.packages.formTitle")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
    <div className="grid gap-4 sm:grid-cols-2">
      <AdminMoneyInput label={t("admin.packages.price")} value={values.price} onChange={(price) => patch({ price })} />
      <AdminTextInput label={t("admin.packages.duration")} type="number" min={1} value={values.durationDays} onChange={(next) => patch({ durationDays: Number(next) })} error={errors.durationDays} required dir="ltr" />
    </div>
    <AdminTextInput label={t("admin.packages.maxServices")} type="number" min={1} value={values.maxServices} onChange={(maxServices) => patch({ maxServices })} dir="ltr" />
    <AdminTextInput label={t("admin.packages.features")} value={values.features} onChange={(features) => patch({ features })} />
    <AdminField label={t("admin.packages.limitsJson")} hint={t("admin.packages.limitsJsonHint")} container="div">
      <textarea
        aria-label={t("admin.packages.limitsJson")}
        value={values.limitsText}
        onChange={(event) => patch({ limitsText: event.target.value })}
        rows={4}
        dir="ltr"
        className="admin-field resize-y font-mono text-xs leading-6"
      />
    </AdminField>
    <AdminSwitch label={t(values.active ? "admin.packages.active" : "admin.packages.inactive")} checked={values.active} onChange={(active) => patch({ active })} />
    {errors.price ? <p role="alert" className="text-xs text-admin-red">{errors.price}</p> : null}
  </div>}
  </AdminFormDrawer>;
}

interface AssignFormValues {
  businessId: string;
  packageId: string;
}

function AssignEditor({ businesses, definitions, initialPackageId, open, onOpenChange, onSaved }: {
  businesses: BusinessDetail[];
  definitions: PackageDefinition[];
  initialPackageId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const instanceKey = useId().replace(/:/g, "");
  const retryKey = useRef(`assignment-${instanceKey}`);
  const retrySequence = useRef(0);
  const activeDefinitions = definitions.filter((definition) => definition.active);
  const freshKey = () => { retrySequence.current += 1; retryKey.current = `assignment-${instanceKey}-${retrySequence.current}`; };
  return <AdminFormDrawer<AssignFormValues>
    key={`assign-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={t("admin.packages.assignTitle")}
    description={t("admin.packages.assignments")}
    submitLabel={t("admin.packages.assign")}
    initialValues={{ businessId: "", packageId: initialPackageId ?? "" }}
    validate={(values) => ({
      ...(!values.businessId ? { businessId: t("admin.packages.selectBusiness") } : {}),
      ...(!values.packageId ? { packageId: t("admin.packages.selectPackage") } : {}),
    })}
    onSubmit={async (values) => {
      try {
        await packageService.assign({ businessId: values.businessId, packageId: values.packageId, idempotencyKey: retryKey.current });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason), { cause: reason });
      }
      freshKey();
      showToast({ title: t("admin.packages.recorded"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminSearchableSelect
      label={t("admin.packages.selectBusiness")}
      value={values.businessId || null}
      options={businesses.map((business) => ({ value: business.id, label: business.name }))}
      onChange={(businessId) => { patch({ businessId: businessId ?? "" }); freshKey(); }}
      error={errors.businessId}
    />
    <AdminSearchableSelect
      label={t("admin.packages.selectPackage")}
      value={values.packageId || null}
      options={activeDefinitions.map((definition) => ({ value: definition.id, label: `${definition.name} · ${formatNumber(definition.price)} ${t("common.currency")}` }))}
      onChange={(packageId) => { patch({ packageId: packageId ?? "" }); freshKey(); }}
      error={errors.packageId}
    />
    {businesses.length === 0 ? <p className="text-xs text-admin-muted">{t("admin.packages.noBusinesses")}</p> : null}
    {activeDefinitions.length === 0 ? <p className="text-xs text-admin-muted">{t("admin.packages.noPackages")}</p> : null}
  </div>}
  </AdminFormDrawer>;
}

function limitsSummary(definition: PackageDefinition): string {
  const parts: string[] = [];
  if (typeof definition.limits.maxServices === "number") {
    parts.push(`${t("admin.packages.maxServices")}: ${formatNumber(definition.limits.maxServices)}`);
  }
  const extra = Object.keys(withoutMaxServices(definition.limits)).length;
  if (extra > 0) parts.push(`${t("admin.packages.limits")}: ${formatNumber(extra)}`);
  return parts.join(" · ") || "—";
}

export function AdminPackages() {
  const resource = useAdminData("admin-packages", async () => {
    const [definitions, assignments, businesses] = await Promise.all([
      packageService.list(),
      packageService.listAssignments(),
      adminService.getBusinesses(),
    ]);
    return { definitions, assignments, businesses };
  });
  const [editing, setEditing] = useState<PackageDefinition>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignPackageId, setAssignPackageId] = useState<string>();

  return <AdminState resource={resource}>{({ definitions, assignments, businesses }, reload) => {
    const openEditor = (definition?: PackageDefinition) => { setEditing(definition); setEditorOpen(true); };
    const openAssign = (definition?: PackageDefinition) => { setAssignPackageId(definition?.id); setAssignOpen(true); };
    const businessName = (id: string) => businesses.find((item) => item.id === id)?.name ?? id;
    const definitionColumns: AdminColumn<PackageDefinition>[] = [
      { key: "name", label: t("admin.packages.formTitle"), value: (row) => row.name, render: (row) => <span className="font-bold">{row.name}</span> },
      { key: "price", label: t("admin.packages.price"), value: (row) => row.price, render: (row) => `${formatNumber(row.price)} ${t("common.currency")}` },
      { key: "duration", label: t("admin.packages.duration"), value: (row) => row.durationDays, render: (row) => t("admin.common.daysCount", { days: formatNumber(row.durationDays) }) },
      { key: "limits", label: t("admin.packages.limits"), value: (row) => JSON.stringify(row.limits), render: (row) => limitsSummary(row), hideBelowXl: true },
      {
        key: "features",
        label: t("admin.packages.features"),
        value: (row) => row.featureFlags.join(", "),
        render: (row) => <span className="flex max-w-52 flex-wrap gap-1">{row.featureFlags.slice(0, 4).map((flag) => <AdminBadge key={flag} tone="neutral">{flag}</AdminBadge>)}{row.featureFlags.length > 4 ? <AdminBadge tone="neutral">+{formatNumber(row.featureFlags.length - 4)}</AdminBadge> : null}</span>,
        hideBelowXl: true,
      },
      {
        key: "active",
        label: t("admin.common.status"),
        value: (row) => row.active ? "active" : "inactive",
        render: (row) => <AdminBadge tone={row.active ? "success" : "danger"} dot>{t(row.active ? "admin.packages.active" : "admin.packages.inactive")}</AdminBadge>,
      },
    ];
    const assignmentColumns: AdminColumn<BusinessPackage>[] = [
      { key: "business", label: t("admin.packages.business"), value: (row) => businessName(row.businessId), render: (row) => <span className="font-bold">{businessName(row.businessId)}</span> },
      { key: "package", label: t("admin.packages.definition"), value: (row) => row.packageName ?? row.packageId, render: (row) => row.packageName ?? definitions.find((item) => item.id === row.packageId)?.name ?? row.packageId },
      { key: "price", label: t("admin.packages.priceSnapshot"), value: (row) => row.packagePrice ?? 0, render: (row) => row.packagePrice != null ? `${formatNumber(row.packagePrice)} ${t("common.currency")}` : "—", hideBelowXl: true },
      {
        key: "status",
        label: t("admin.packages.status"),
        value: (row) => row.status,
        render: (row) => <AdminBadge tone={row.status === "active" ? "success" : "neutral"} dot>{t(row.status === "active" ? "admin.packages.statusActive" : "admin.packages.expired")}</AdminBadge>,
      },
      {
        key: "expiresAt",
        label: t("admin.packages.expiresAt"),
        value: (row) => formatJalaliDate(row.expiresAt),
        sortValue: (row) => row.expiresAt,
        render: (row) => formatJalaliDate(row.expiresAt),
        hideBelowXl: true,
      },
      {
        key: "createdAt",
        label: t("admin.packages.createdAt"),
        value: (row) => formatJalaliDate(row.createdAt),
        sortValue: (row) => row.createdAt,
        render: (row) => formatJalaliDate(row.createdAt),
        hideBelowXl: true,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.packages.title")]}
        title={t("admin.packages.title")}
        description={t("admin.packages.description")}
        actions={<span className="flex gap-2">
          <AdminButton tone="soft" onClick={() => openAssign()}><IconPlus className="icon-sm" />{t("admin.packages.assign")}</AdminButton>
          <AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("admin.packages.new")}</AdminButton>
        </span>}
      />
      <DataTable<PackageDefinition>
        title={t("admin.packages.definitions")}
        rows={definitions}
        columns={definitionColumns}
        pageSize={10}
        prefix="def-"
        mobileCards
        search={(row) => `${row.name} ${row.featureFlags.join(" ")}`}
        filters={[{
          key: "status",
          label: t("admin.common.status"),
          value: (row) => row.active ? "active" : "inactive",
          options: [
            { value: "active", label: t("admin.packages.active") },
            { value: "inactive", label: t("admin.packages.inactive") },
          ],
        }]}
        actions={(row) => [
          { label: t("admin.packages.edit"), icon: IconEdit, run: () => openEditor(row) },
          ...(row.active ? [{ label: t("admin.packages.assign"), icon: IconPlus, run: () => openAssign(row) }] : []),
        ]}
      />
      <DataTable<BusinessPackage>
        title={t("admin.packages.assignments")}
        rows={assignments}
        columns={assignmentColumns}
        pageSize={10}
        prefix="asg-"
        mobileCards
        search={(row) => `${businessName(row.businessId)} ${row.packageName ?? row.packageId}`}
        filters={[{
          key: "status",
          label: t("admin.packages.status"),
          value: (row) => row.status,
          options: [
            { value: "active", label: t("admin.packages.statusActive") },
            { value: "expired", label: t("admin.packages.expired") },
          ],
        }]}
      />
      <PackageEditor
        definition={editing}
        open={editorOpen}
        onOpenChange={setEditorOpen}
        onSaved={() => { setEditorOpen(false); reload(); }}
      />
      <AssignEditor
        businesses={businesses}
        definitions={definitions}
        initialPackageId={assignPackageId}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        onSaved={() => { setAssignOpen(false); reload(); }}
      />
    </div>;
  }}</AdminState>;
}
