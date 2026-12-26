import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { StatusBadge } from "@/components/base/StatusBadge";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { adminService, packageService } from "@/services";
import type { BusinessDetail, PackageDefinition, PackageLimits } from "@/types/models";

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

function PackageForm({
  definition,
  onSaved,
  onCancel,
}: {
  definition?: PackageDefinition;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(definition?.name ?? "");
  const [price, setPrice] = useState(String(definition?.price ?? ""));
  const [duration, setDuration] = useState(String(definition?.durationDays ?? ""));
  const [maxServices, setMaxServices] = useState(
    typeof definition?.limits.maxServices === "number" ? String(definition.limits.maxServices) : "",
  );
  const [features, setFeatures] = useState(definition?.featureFlags.join(", ") ?? "");
  const [limitsText, setLimitsText] = useState(() => JSON.stringify(withoutMaxServices(definition?.limits ?? {}), null, 2));
  const [active, setActive] = useState(definition?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const extra = parseExtraLimits(limitsText);
      const limits: PackageLimits = { ...extra };
      if (maxServices.trim()) {
        const value = Number(maxServices);
        if (!Number.isInteger(value) || value <= 0) throw new Error("package:invalid_limit");
        limits.maxServices = value;
      }
      await packageService.save({
        id: definition?.id,
        name,
        price: Number(price),
        durationDays: Number(duration),
        limits,
        featureFlags: features.split(/[,،]/),
        active,
      });
      setMessage(t("admin.common.saved"));
      if (!definition) {
        setName("");
        setPrice("");
        setDuration("");
        setMaxServices("");
        setFeatures("");
        setLimitsText("{}");
      }
      onSaved();
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(code.includes("invalid_limit") ? t("admin.packages.invalidLimit") : t("admin.packages.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Input label={t("admin.packages.formTitle")} value={name} onChange={(event) => setName(event.target.value)} />
        <Input label={t("admin.packages.price")} type="number" min={0} step={1} value={price} onChange={(event) => setPrice(event.target.value)} dir="ltr" />
        <Input label={t("admin.packages.duration")} type="number" min={1} step={1} value={duration} onChange={(event) => setDuration(event.target.value)} dir="ltr" />
        <Input label={t("admin.packages.maxServices")} type="number" min={1} step={1} value={maxServices} onChange={(event) => setMaxServices(event.target.value)} dir="ltr" />
      </div>
      <Input label={t("admin.packages.features")} value={features} onChange={(event) => setFeatures(event.target.value)} />
      <div className="flex flex-col gap-1">
        <label htmlFor={definition ? `limits-${definition.id}` : "limits-new"} className="text-small text-text-muted">{t("admin.packages.limitsJson")}</label>
        <textarea
          id={definition ? `limits-${definition.id}` : "limits-new"}
          className="ui-field min-h-24 w-full resize-y p-3 text-small"
          dir="ltr"
          placeholder={`${t("admin.packages.limitsJson")}…`}
          value={limitsText}
          onChange={(event) => setLimitsText(event.target.value)}
          aria-describedby={definition ? `limits-hint-${definition.id}` : "limits-hint-new"}
        />
        <p id={definition ? `limits-hint-${definition.id}` : "limits-hint-new"} className="text-small text-text-muted">{t("admin.packages.limitsJsonHint")}</p>
      </div>
      <label className="flex items-center gap-2 text-small text-text">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t(active ? "admin.packages.active" : "admin.packages.inactive")}
      </label>
      <p className="text-small text-text-muted">{t("admin.packages.note")}</p>
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      <div className="flex gap-2">
        <Button onClick={() => void save()} disabled={saving || !name.trim() || !price.trim() || !duration.trim()}>
          {saving ? t("common.loading") : t(definition ? "admin.packages.save" : "admin.packages.create")}
        </Button>
        {onCancel ? <Button variant="soft" onClick={onCancel}>{t("admin.packages.cancel")}</Button> : null}
      </div>
    </div>
  );
}

function AssignmentForm({
  businesses,
  definitions,
  onSaved,
}: {
  businesses: BusinessDetail[];
  definitions: PackageDefinition[];
  onSaved: () => void;
}) {
  const [businessId, setBusinessId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [retryKey, setRetryKey] = useState(() => `assignment-${Date.now()}`);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const activeDefinitions = definitions.filter((definition) => definition.active);
  const newRetryKey = () => setRetryKey(`assignment-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const assign = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (!businessId || !packageId) throw new Error("package:invalid");
      await packageService.assign({ businessId, packageId, idempotencyKey: retryKey });
      setMessage(t("admin.packages.recorded"));
      newRetryKey();
      onSaved();
    } catch {
      setError(t("admin.packages.assignmentError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 md:grid-cols-3">
      <label className="flex flex-col gap-1 text-small text-text-muted">
        {t("admin.packages.selectBusiness")}
        <select aria-label={t("admin.packages.selectBusiness")} className="ui-field w-full" value={businessId} onChange={(event) => { setBusinessId(event.target.value); newRetryKey(); }}>
          <option value="">{t("admin.packages.selectBusiness")}</option>
          {businesses.map((business) => <option key={business.id} value={business.id}>{business.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-small text-text-muted">
        {t("admin.packages.selectPackage")}
        <select aria-label={t("admin.packages.selectPackage")} className="ui-field w-full" value={packageId} onChange={(event) => { setPackageId(event.target.value); newRetryKey(); }}>
          <option value="">{t("admin.packages.selectPackage")}</option>
          {activeDefinitions.map((definition) => <option key={definition.id} value={definition.id}>{definition.name}</option>)}
        </select>
      </label>
      <Button onClick={() => void assign()} disabled={saving || !businessId || !packageId || businesses.length === 0 || activeDefinitions.length === 0}>
        {saving ? t("common.loading") : t("admin.packages.assign")}
      </Button>
      {businesses.length === 0 ? <p className="text-small text-text-muted">{t("admin.packages.noBusinesses")}</p> : null}
      {activeDefinitions.length === 0 ? <p className="text-small text-text-muted">{t("admin.packages.noPackages")}</p> : null}
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}

export function AdminPackages() {
  const resource = useAdminData("packages", async () => {
    const [definitions, assignments, businesses] = await Promise.all([
      packageService.list(),
      packageService.listAssignments(),
      adminService.getBusinesses(),
    ]);
    return { definitions, assignments, businesses };
  });
  const [editing, setEditing] = useState<PackageDefinition | null>(null);

  return (
    <AdminSection title={t("admin.packages.title")} description={t("admin.packages.description")}>
      <AdminState resource={resource}>
        {({ definitions, assignments, businesses }, reload) => (
          <>
            <PackageForm
              key={editing?.id ?? "new"}
              definition={editing ?? undefined}
              onSaved={() => { setEditing(null); reload(); }}
              onCancel={editing ? () => setEditing(null) : undefined}
            />
            <section className="flex flex-col gap-3">
              <h3 className="text-body font-bold text-text">{t("admin.packages.assignments")}</h3>
              <AssignmentForm businesses={businesses} definitions={definitions} onSaved={reload} />
              {assignments.length === 0 ? <EmptyState message={t("admin.packages.noAssignment")} /> : (
                <AdminTable headers={[t("admin.packages.business"), t("admin.packages.definition"), t("admin.packages.status"), t("admin.packages.expiresAt")]}>
                  {assignments.map((assignment) => {
                    const definition = definitions.find((item) => item.id === assignment.packageId);
                    return (
                      <tr key={assignment.id}>
                        <AdminCell>{businesses.find((item) => item.id === assignment.businessId)?.name ?? assignment.businessId}</AdminCell>
                        <AdminCell>{assignment.packageName ?? definition?.name ?? assignment.packageId}</AdminCell>
                        <AdminCell><StatusBadge tone={assignment.status === "active" ? "success" : "info"}>{t(assignment.status === "active" ? "admin.packages.statusActive" : "admin.packages.expired")}</StatusBadge></AdminCell>
                        <AdminCell>{formatJalaliDayMonth(assignment.expiresAt)}</AdminCell>
                      </tr>
                    );
                  })}
                </AdminTable>
              )}
            </section>
            <section className="flex flex-col gap-3">
              <h3 className="text-body font-bold text-text">{t("admin.packages.definitions")}</h3>
              {definitions.length === 0 ? <EmptyState message={t("admin.packages.empty")} /> : (
                <AdminTable headers={[t("admin.packages.formTitle"), t("admin.packages.price"), t("admin.packages.duration"), t("admin.packages.limits"), t("admin.packages.features"), t("admin.common.status"), t("admin.common.actions")]}>
                  {definitions.map((definition) => (
                    <tr key={definition.id}>
                      <AdminCell>{definition.name}</AdminCell>
                      <AdminCell>{formatNumber(definition.price)}</AdminCell>
                      <AdminCell>{formatNumber(definition.durationDays)}</AdminCell>
                      <AdminCell><code dir="ltr">{JSON.stringify(definition.limits)}</code></AdminCell>
                      <AdminCell>{definition.featureFlags.join(", ") || "—"}</AdminCell>
                      <AdminCell><StatusBadge tone={definition.active ? "success" : "danger"}>{t(definition.active ? "admin.packages.active" : "admin.packages.inactive")}</StatusBadge></AdminCell>
                      <AdminCell><Button size="sm" variant="soft" onClick={() => setEditing(definition)}>{t("admin.packages.edit")}</Button></AdminCell>
                    </tr>
                  ))}
                </AdminTable>
              )}
            </section>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
