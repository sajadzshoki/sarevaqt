import { useEffect, useState } from "react";
import { IconUsers } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { Skeleton } from "@/components/base/Skeleton";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatJalaliDayMonth } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { businessManagementService } from "@/services";
import type { BusinessCustomer } from "@/types/models";
import { Thumb } from "@/components/base/Thumb";

function CustomersContent({ businessId }: { businessId: string }) {
  const [customers, setCustomers] = useState<BusinessCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return businessManagementService.listCustomers(businessId);
      })
      .then((items) => { if (active) setCustomers(items); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [businessId, revision]);

  const add = async () => {
    setSaving(true);
    setFormError("");
    setMessage("");
    try {
      await businessManagementService.addCustomer(businessId, { phone, name: name.trim() || undefined });
      setPhone("");
      setName("");
      setMessage(t("manage.panel.customerAdded"));
      setRevision((value) => value + 1);
    } catch (reason) {
      setFormError(reason instanceof Error && reason.message === "business:invalid_phone"
        ? t("manage.panel.invalidPhone")
        : t("manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t("manage.panel.addCustomer")}</h2>
        <Input label={t("manage.panel.customerPhone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" />
        <Input label={t("manage.panel.customerName")} value={name} onChange={(event) => setName(event.target.value)} />
        {formError ? <p role="alert" className="text-small text-danger">{formError}</p> : null}
        {message ? <p role="status" className="text-small text-success">{message}</p> : null}
        <Button onClick={add} disabled={saving || !phone.trim()}>{saving ? t("common.loading") : t("manage.panel.addCustomer")}</Button>
      </Card>
      {loading ? <div aria-busy="true" className="grid gap-2"><Skeleton className="h-20 w-full rounded-lg" /><Skeleton className="h-20 w-full rounded-lg" /></div> : error ? (
        <EmptyState message={t("common.error")} />
      ) : customers.length === 0 ? <EmptyState message={t("manage.panel.emptyCustomers")} /> : (
        <ul className="flex flex-col gap-2" aria-label={t("manage.panel.customersTitle")}>
          {customers.map((customer) => (
            <li key={customer.id}>
              <ListRow
                leading={customer.avatarUrl ? <Thumb src={mediaUrl(customer.avatarUrl)} size="sm" /> : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><IconUsers className="icon-md text-primary" aria-hidden="true" /></span>}
                title={customer.name || customer.phone || t("manage.panel.customer")}
                subtitle={customer.phone ? `${customer.phone} · ${t("manage.panel.customerSince", { date: formatJalaliDayMonth(customer.createdAt) })}` : t("manage.panel.customerSince", { date: formatJalaliDayMonth(customer.createdAt) })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BusinessCustomersPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.customersTitle")} description={t("manage.panel.customersDescription")} onBack={onBack}>
      {() => <CustomersContent businessId={businessId} />}
    </ManagementPanel>
  );
}
