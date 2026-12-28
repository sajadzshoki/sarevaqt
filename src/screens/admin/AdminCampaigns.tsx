import { IconEdit, IconGift, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminBadge,
  AdminButton,
  AdminPageHeader,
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
import { firstNCustomerIds } from "@/lib/campaigns";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { adminService, campaignService } from "@/services";
import type { AdminUser, Campaign } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

interface CampaignFormValues {
  id: string;
  title: string;
  limit: string;
  active: boolean;
}

function CampaignEditor({ campaign, open, onOpenChange, onSaved }: {
  campaign?: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  return <AdminFormDrawer<CampaignFormValues>
    key={`${campaign?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={campaign ? t("admin.campaigns.save") : t("admin.campaigns.new")}
    description={t("admin.campaigns.description")}
    submitLabel={campaign ? t("admin.campaigns.save") : t("admin.campaigns.create")}
    initialValues={{
      id: campaign?.id ?? "",
      title: campaign?.title ?? "",
      limit: String(campaign?.limit ?? 10),
      active: campaign?.active ?? true,
    }}
    validate={(values) => ({
      ...(!values.title.trim() ? { title: t("admin.campaigns.formTitle") } : {}),
      ...(!Number.isInteger(Number(values.limit)) || Number(values.limit) <= 0 ? { limit: t("admin.campaigns.invalidLimit") } : {}),
    })}
    onSubmit={async (values) => {
      try {
        await campaignService.save({
          ...(values.id ? { id: values.id } : {}),
          title: values.title.trim(),
          limit: Number(values.limit),
          active: values.active,
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason));
      }
      showToast({ title: t("admin.common.saved"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("admin.campaigns.formTitle")} value={values.title} onChange={(title) => patch({ title })} error={errors.title} required />
    <AdminTextInput label={t("admin.campaigns.limit")} type="number" min={1} value={values.limit} onChange={(limit) => patch({ limit })} error={errors.limit} required dir="ltr" />
    <p className="text-xs leading-6 text-[var(--admin-muted)]">
      {t("admin.campaigns.firstN")} {t("admin.campaigns.oneRedemption")}
    </p>
    <AdminSwitch label={t(values.active ? "admin.campaigns.active" : "admin.campaigns.inactive")} checked={values.active} onChange={(active) => patch({ active })} />
  </div>}
  </AdminFormDrawer>;
}

function RedeemEditor({ campaign, users, open, onOpenChange, onSaved }: {
  campaign?: Campaign;
  users: AdminUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const eligible = campaign ? new Set(firstNCustomerIds(users, campaign.limit)) : new Set<string>();
  const customers = users.filter((user) => user.role === "customer" && user.active !== false && eligible.has(user.id));
  return <AdminFormDrawer<{ customerId: string }>
    key={`${campaign?.id ?? "none"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={t("admin.campaigns.redeem")}
    description={campaign ? `${campaign.title} · ${t("admin.campaigns.remaining")}: ${formatNumber(Math.max(0, campaign.limit - campaign.usedCount))}` : ""}
    submitLabel={t("admin.campaigns.redeem")}
    initialValues={{ customerId: "" }}
    validate={(values) => ({ ...(!values.customerId ? { customerId: t("admin.campaigns.customerRequired") } : {}) })}
    onSubmit={async (values) => {
      if (!campaign) return;
      try {
        await campaignService.redeem(campaign.id, values.customerId);
      } catch (reason) {
        throw new Error(adminErrorMessage(reason));
      }
      showToast({ title: t("admin.campaigns.recorded"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminSearchableSelect
      label={t("admin.campaigns.customer")}
      value={values.customerId || null}
      options={customers.map((user) => ({ value: user.id, label: `${user.name || user.phone} · ${user.phone}` }))}
      onChange={(customerId) => patch({ customerId: customerId ?? "" })}
      error={errors.customerId}
    />
    {customers.length === 0 ? <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.campaigns.noCustomers")}</p> : null}
  </div>}
  </AdminFormDrawer>;
}

export function AdminCampaigns() {
  const resource = useAdminData("admin-campaigns", async () => {
    const [items, users] = await Promise.all([campaignService.list(), adminService.getUsers()]);
    return { items, users };
  });
  const [editing, setEditing] = useState<Campaign>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [redeeming, setRedeeming] = useState<Campaign>();
  const [redeemOpen, setRedeemOpen] = useState(false);

  return <AdminState resource={resource}>{({ items, users }, reload) => {
    const openEditor = (campaign?: Campaign) => { setEditing(campaign); setEditorOpen(true); };
    const columns: AdminColumn<Campaign>[] = [
      { key: "title", label: t("admin.campaigns.formTitle"), value: (row) => row.title, render: (row) => <span className="font-bold">{row.title}</span> },
      { key: "limit", label: t("admin.campaigns.limit"), value: (row) => row.limit, render: (row) => formatNumber(row.limit) },
      {
        key: "used",
        label: t("admin.campaigns.used"),
        value: (row) => row.usedCount,
        render: (row) => {
          const remaining = Math.max(0, row.limit - row.usedCount);
          const percent = row.limit > 0 ? Math.min(100, Math.round((row.usedCount / row.limit) * 100)) : 0;
          return <span className="flex min-w-36 flex-col gap-1.5">
            <span>{formatNumber(row.usedCount)} · {t("admin.campaigns.remaining")}: {formatNumber(remaining)}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-[var(--admin-soft)]">
              <span className="block h-full rounded-full bg-[var(--admin-primary)]" style={{ width: `${percent}%` }} />
            </span>
          </span>;
        },
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (row) => row.active ? "active" : "inactive",
        render: (row) => <AdminBadge tone={row.active ? "success" : "danger"} dot>{t(row.active ? "admin.campaigns.active" : "admin.campaigns.inactive")}</AdminBadge>,
      },
      {
        key: "createdAt",
        label: t("admin.common.date"),
        value: (row) => formatJalaliDate(row.createdAt),
        sortValue: (row) => row.createdAt,
        render: (row) => formatJalaliDate(row.createdAt),
        hideBelowXl: true,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.campaigns.title")]}
        title={t("admin.campaigns.title")}
        description={t("admin.campaigns.description")}
        actions={<AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("admin.campaigns.new")}</AdminButton>}
      />
      <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.campaigns.firstN")} {t("admin.campaigns.oneRedemption")}</p>
      <DataTable<Campaign>
        title={t("admin.campaigns.title")}
        rows={items}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(row) => row.title}
        filters={[{
          key: "status",
          label: t("admin.common.status"),
          value: (row) => row.active ? "active" : "inactive",
          options: [
            { value: "active", label: t("admin.campaigns.active") },
            { value: "inactive", label: t("admin.campaigns.inactive") },
          ],
        }]}
        actions={(row) => [
          { label: t("admin.campaigns.save"), icon: IconEdit, run: () => openEditor(row) },
          ...(row.active && row.usedCount < row.limit
            ? [{ label: t("admin.campaigns.redeem"), icon: IconGift, run: () => { setRedeeming(row); setRedeemOpen(true); } }]
            : []),
        ]}
      />
      <CampaignEditor
        campaign={editing}
        open={editorOpen}
        onOpenChange={setEditorOpen}
        onSaved={() => { setEditorOpen(false); reload(); }}
      />
      <RedeemEditor
        campaign={redeeming}
        users={users}
        open={redeemOpen}
        onOpenChange={setRedeemOpen}
        onSaved={() => { setRedeemOpen(false); reload(); }}
      />
    </div>;
  }}</AdminState>;
}
