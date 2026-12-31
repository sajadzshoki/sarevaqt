import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { Select } from "@/components/base/Select";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { BookingImpactNotice } from "@/components/management/BookingImpactNotice";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import { formatNumber } from "@/lib/format";
import type { BusinessDetail, DepositKind, PaymentMode, Service } from "@/types/models";

function ServicesForm({ business, onSaved, readOnly = false }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void; readOnly?: boolean }) {
  const showcase = (business.mode ?? "booking") === "showcase";
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(showcase ? "" : "30");
  const [price, setPrice] = useState(showcase ? "" : "0");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("none");
  const [depositKind, setDepositKind] = useState<DepositKind>("percent");
  const [depositValue, setDepositValue] = useState("0");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setEditingId(null);
    setName("");
    setDuration(showcase ? "" : "30");
    setPrice(showcase ? "" : "0");
    setPaymentMode("none");
    setDepositKind("percent");
    setDepositValue("0");
    setActive(true);
    setError("");
  };

  const edit = (service: Service) => {
    setEditingId(service.id);
    setName(service.name);
    setDuration(service.durationMinutes == null ? "" : String(service.durationMinutes));
    setPrice(service.price == null ? "" : String(service.price));
    setPaymentMode(service.paymentMode ?? "none");
    setDepositKind(service.depositKind ?? "percent");
    setDepositValue(String(service.depositValue ?? 0));
    setActive(service.active !== false);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.saveService(business.id, {
        id: editingId ?? undefined,
        name,
        durationMinutes: showcase && duration.trim() === "" ? null : Number(duration),
        price: showcase && price.trim() === "" ? null : Number(price),
        paymentMode: showcase ? "none" : paymentMode,
        depositKind,
        depositValue: Number(depositValue),
        active,
      });
      onSaved(detail);
      setSaved(true);
      reset();
    } catch {
      setError(t("manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (service: Service) => {
    setError("");
    try {
      const detail = await businessManagementService.saveService(business.id, {
        id: service.id,
        name: service.name,
        durationMinutes: showcase ? service.durationMinutes : service.durationMinutes ?? 30,
        price: showcase ? service.price : service.price ?? 0,
        paymentMode: showcase ? "none" : service.paymentMode ?? "none",
        depositKind: service.depositKind,
        depositValue: service.depositValue,
        active: service.active === false,
      });
      onSaved(detail);
    } catch {
      setError(t("manage.panel.error"));
    }
  };

  if (readOnly && business.services.length === 0) {
    return <EmptyState message={t("frontend.business.emptyServices")} />;
  }

  if (readOnly) {
    return (
      <ul className="flex flex-col gap-2" aria-label={t("manage.panel.servicesTitle")}>
        {business.services.map((service) => (
          <li key={service.id}>
            <ListRow
              title={service.name}
              subtitle={`${t("common.minutes", { count: formatNumber(service.durationMinutes ?? 0) })} · ${t("common.price", { amount: formatNumber(service.price ?? 0) })}`}
              leading={<StatusBadge tone={service.active === false ? "danger" : "success"}>{t(service.active === false ? "manage.panel.inactive" : "manage.panel.active")}</StatusBadge>}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t(editingId ? "manage.panel.editService" : "manage.panel.newService")}</h2>
        <Input label={t("manage.panel.serviceName")} value={name} onChange={(event) => setName(event.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label={t("manage.panel.duration")} type="number" min={1} max={1440} value={duration} onChange={(event) => setDuration(event.target.value)} />
          <Input label={t("manage.panel.price")} type="number" min={0} max={1000000000} value={price} onChange={(event) => setPrice(event.target.value)} />
        </div>
        {!showcase ? (
          <>
            <Select
              label={t("manage.panel.paymentMode")}
              value={paymentMode}
              options={[
                { value: "none", label: t("manage.panel.paymentNone") },
                { value: "deposit", label: t("manage.panel.paymentDeposit") },
              ]}
              onChange={(value) => setPaymentMode(value as PaymentMode)}
            />
            {paymentMode === "deposit" ? (
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label={t("manage.panel.depositKind")}
                  value={depositKind}
                  options={[
                    { value: "percent", label: t("manage.panel.depositPercent") },
                    { value: "fixed", label: t("manage.panel.depositFixed") },
                  ]}
                  onChange={(value) => setDepositKind(value as DepositKind)}
                />
                <Input label={t("manage.panel.depositValue")} type="number" min={0} value={depositValue} onChange={(event) => setDepositValue(event.target.value)} />
              </div>
            ) : null}
          </>
        ) : <p className="text-small text-text-muted">{t("manage.panel.showcaseCatalog")}</p>}
        <label className="flex items-center gap-2 text-small text-text">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          {t("manage.panel.active")}
        </label>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</Button>
          {editingId ? <Button variant="soft" onClick={reset}>{t("common.cancel")}</Button> : null}
        </div>
      </Card>

      {business.services.length === 0 ? <EmptyState message={t("frontend.business.emptyServices")} /> : (
      <ul className="flex flex-col gap-2" aria-label={t("manage.panel.servicesTitle")}>
        {business.services.map((service) => (
          <li key={service.id}>
            <ListRow
              title={service.name}
              subtitle={`${t("common.minutes", { count: formatNumber(service.durationMinutes ?? 0) })} · ${t("common.price", { amount: formatNumber(service.price ?? 0) })}`}
              leading={<StatusBadge tone={service.active === false ? "danger" : "success"}>{t(service.active === false ? "manage.panel.inactive" : "manage.panel.active")}</StatusBadge>}
              trailing={<div className="flex gap-1"><Button variant="soft" size="sm" onClick={() => edit(service)}>{t("manage.panel.edit")}</Button><Button variant="soft" size="sm" onClick={() => toggle(service)}>{t(service.active === false ? "manage.panel.activate" : "manage.panel.deactivate")}</Button></div>}
            />
          </li>
        ))}
      </ul>
      )}
      <BookingImpactNotice business={business} enabled={!readOnly} />
    </div>
  );
}

export function BusinessServicesPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin" && session.role !== "staff") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.servicesTitle")} description={t("manage.panel.servicesDescription")} onBack={onBack}>
      {(business, onSaved) => <ServicesForm business={business} onSaved={onSaved} readOnly={session.role === "staff"} />}
    </ManagementPanel>
  );
}
