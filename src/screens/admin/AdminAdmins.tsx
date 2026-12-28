import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminAvatar,
  AdminBadge,
  AdminButton,
  AdminPageHeader,
  useAdminToast,
  type AdminTone,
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
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDate } from "@/lib/format";
import { adminService } from "@/services";
import {
  adminRolePresets,
  adminSections,
  presetForPermissions,
  presetPermissions,
  type AdminSection,
} from "@/services/admin/shared";
import type { AdminAccess, AdminRolePreset } from "@/types/models";
import type { AdminAccount } from "@/services/types";
import { adminErrorMessage } from "./adminErrors";

export const sectionMessages: Record<AdminSection, MessageKey> = {
  overview: "admin.sections.overview",
  businesses: "admin.sections.businesses",
  users: "admin.sections.users",
  bookings: "admin.sections.bookings",
  finance: "admin.sections.finance",
  referrals: "admin.sections.referrals",
  packages: "admin.sections.packages",
  campaigns: "admin.sections.campaigns",
  locations: "admin.sections.locations",
  categories: "admin.sections.categories",
  reviews: "admin.sections.reviews",
  notifications: "admin.sections.notifications",
  "home-banner": "admin.sections.home-banner",
  content: "admin.sections.content",
  "app-versions": "admin.sections.app-versions",
  feedback: "admin.sections.feedback",
  settings: "admin.sections.settings",
  admins: "admin.sections.admins",
  activity: "admin.sections.activity",
};

const presetMessages: Record<AdminRolePreset | "custom", MessageKey> = {
  super_admin: "admin.admins.presetSuperAdmin",
  operations: "admin.admins.presetOperations",
  finance: "admin.admins.presetFinance",
  content: "admin.admins.presetContent",
  viewer: "admin.admins.presetViewer",
  custom: "admin.admins.presetCustom",
};

const presetTones: Record<AdminRolePreset | "custom", AdminTone> = {
  super_admin: "danger",
  operations: "primary",
  finance: "success",
  content: "info",
  viewer: "neutral",
  custom: "warning",
};

const accessMessages: Record<AdminAccess, MessageKey> = {
  none: "admin.admins.accessNone",
  view: "admin.admins.accessView",
  edit: "admin.admins.accessEdit",
};

export function presetLabel(preset: AdminRolePreset | "custom"): string {
  return t(presetMessages[preset]);
}

interface AdminFormValues {
  id: string;
  name: string;
  phone: string;
  password: string;
  active: boolean;
  preset: string;
  permissions: Record<string, AdminAccess>;
}

function AdminEditor({ account, open, onOpenChange, onSaved }: {
  account?: AdminAccount;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const initialPermissions = account?.permissions ?? presetPermissions("operations");
  const initialPreset = account ? presetForPermissions(account.permissions) : "operations";
  return <AdminFormDrawer<AdminFormValues>
    key={`${account?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={account ? t("admin.admins.edit") : t("admin.admins.add")}
    description={t("admin.admins.description")}
    submitLabel={t("admin.common.save")}
    wide
    initialValues={{
      id: account?.id ?? "",
      name: account?.name ?? "",
      phone: account?.phone ?? "",
      password: "",
      active: account?.active ?? true,
      preset: initialPreset,
      permissions: Object.fromEntries(adminSections.map((section) => [section, initialPermissions[section] ?? "none"])),
    }}
    validate={(values) => ({
      ...(!values.name.trim() ? { name: t("admin.common.name") } : {}),
      ...(!values.phone.trim() ? { phone: t("admin.users.phone") } : {}),
      ...(!values.id && values.password.length < 4 ? { password: t("admin.admins.password") } : {}),
    })}
    onSubmit={async (values) => {
      const detected = presetForPermissions(values.permissions);
      try {
        await adminService.saveAdmin({
          ...(values.id ? { id: values.id } : {}),
          name: values.name.trim(),
          phone: values.phone.trim(),
          ...(values.password ? { password: values.password } : {}),
          active: values.active,
          permissions: values.permissions,
          adminRole: detected === "custom" ? undefined : detected,
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason));
      }
      showToast({ title: t("admin.admins.savedToast"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => {
    const applyPreset = (preset: string) => {
      if (preset === "custom") {
        patch({ preset });
        return;
      }
      patch({ preset, permissions: { ...presetPermissions(preset as AdminRolePreset) } });
    };
    const setAccess = (section: AdminSection, access: AdminAccess) => {
      const permissions = { ...values.permissions, [section]: access };
      patch({ permissions, preset: presetForPermissions(permissions) });
    };
    return <div className="flex flex-col gap-4">
      <AdminTextInput label={t("admin.common.name")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminTextInput label={t("admin.users.phone")} value={values.phone} onChange={(phone) => patch({ phone })} error={errors.phone} required dir="ltr" />
        <AdminTextInput
          label={t("admin.admins.password")}
          type="password"
          value={values.password}
          onChange={(password) => patch({ password })}
          error={errors.password}
          hint={values.id ? t("admin.admins.passwordHint") : undefined}
          required={!values.id}
          dir="ltr"
        />
      </div>
      <AdminSearchableSelect
        label={t("admin.admins.preset")}
        value={values.preset}
        options={[
          ...adminRolePresets.map((preset) => ({ value: preset, label: presetLabel(preset) })),
          { value: "custom", label: presetLabel("custom") },
        ]}
        onChange={(preset) => applyPreset(preset ?? "custom")}
      />
      <AdminSwitch label={t("admin.common.active")} checked={values.active} onChange={(active) => patch({ active })} />
      <div>
        <h3 className="pb-2 text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.admins.matrixTitle")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {adminSections.map((section) => <AdminSearchableSelect
            key={section}
            label={t(sectionMessages[section])}
            value={values.permissions[section] ?? "none"}
            options={(["none", "view", "edit"] as AdminAccess[]).map((access) => ({ value: access, label: t(accessMessages[access]) }))}
            onChange={(access) => setAccess(section, (access as AdminAccess | null) ?? "none")}
          />)}
        </div>
      </div>
    </div>;
  }}
  </AdminFormDrawer>;
}

export function AdminAdmins() {
  const resource = useAdminData("admin-admins", () => adminService.getAdmins());
  const [editing, setEditing] = useState<AdminAccount>();
  const [open, setOpen] = useState(false);

  return <AdminState resource={resource}>{(admins, reload) => {
    const columns: AdminColumn<AdminAccount>[] = [
      {
        key: "admin",
        label: t("admin.common.name"),
        value: (row) => `${row.name} ${row.phone}`,
        render: (row) => <span className="flex items-center gap-2.5">
          <AdminAvatar name={row.name} id={row.id} />
          <span><span className="block font-bold">{row.name}</span><span className="block text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{row.phone}</span></span>
        </span>,
      },
      {
        key: "preset",
        label: t("admin.admins.preset"),
        value: (row) => presetLabel(presetForPermissions(row.permissions)),
        render: (row) => {
          const preset = presetForPermissions(row.permissions);
          return <AdminBadge tone={presetTones[preset]}>{presetLabel(preset)}</AdminBadge>;
        },
      },
      {
        key: "createdAt",
        label: t("admin.common.date"),
        value: (row) => row.createdAt ? formatJalaliDate(row.createdAt) : "",
        sortValue: (row) => row.createdAt ?? "",
        render: (row) => row.createdAt ? formatJalaliDate(row.createdAt) : "—",
        hideBelowXl: true,
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (row) => row.active ? "active" : "inactive",
        render: (row) => <AdminBadge tone={row.active ? "success" : "danger"} dot>
          {t(row.active ? "admin.common.active" : "admin.common.inactive")}
        </AdminBadge>,
      },
    ];
    const openEditor = (account?: AdminAccount) => { setEditing(account); setOpen(true); };
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.admins.title")]}
        title={t("admin.admins.title")}
        description={t("admin.admins.description")}
        actions={<AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("admin.admins.add")}</AdminButton>}
      />
      <DataTable<AdminAccount>
        title={t("admin.admins.title")}
        rows={admins}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(row) => `${row.name} ${row.phone}`}
        filters={[{
          key: "status",
          label: t("admin.common.status"),
          value: (row) => row.active ? "active" : "inactive",
          options: [
            { value: "active", label: t("admin.common.active") },
            { value: "inactive", label: t("admin.common.inactive") },
          ],
        }]}
        actions={(row) => [{ label: t("admin.admins.edit"), icon: IconEdit, run: () => openEditor(row) }]}
        detail={(row) => {
          const preset = presetForPermissions(row.permissions);
          return <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <AdminBadge tone={presetTones[preset]}>{presetLabel(preset)}</AdminBadge>
              <AdminBadge tone={row.active ? "success" : "danger"} dot>{t(row.active ? "admin.common.active" : "admin.common.inactive")}</AdminBadge>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {adminSections.map((section) => <p key={section} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--admin-muted)]">{t(sectionMessages[section])}</span>
                <AdminBadge tone={row.permissions[section] === "edit" ? "success" : row.permissions[section] === "view" ? "info" : "neutral"}>
                  {t(accessMessages[(row.permissions[section] as AdminAccess | undefined) ?? "none"])}
                </AdminBadge>
              </p>)}
            </div>
          </div>;
        }}
        detailTitle={(row) => `${row.name} · ${row.phone}`}
      />
      <AdminEditor
        account={editing}
        open={open}
        onOpenChange={setOpen}
        onSaved={() => { setOpen(false); reload(); }}
      />
    </div>;
  }}</AdminState>;
}
