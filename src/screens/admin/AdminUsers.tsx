import { IconBan, IconCheck, IconEdit, IconPlus } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import {
  AdminAvatar,
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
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
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { bookingStatusLabel } from "@/components/management/bookingPresentation";
import { adminService } from "@/services";
import type { AdminReview } from "@/services/types";
import type { AdminUser, Booking, BusinessDetail, City, Role } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

const roleMessages: Record<string, MessageKey> = {
  customer: "admin.users.roleCustomer",
  business: "admin.users.roleBusiness",
  staff: "admin.users.roleStaff",
  admin: "admin.users.roleAdmin",
  guest: "admin.users.roleCustomer",
};

const roleTones: Record<string, AdminTone> = {
  customer: "info",
  business: "primary",
  staff: "warning",
  admin: "danger",
  guest: "neutral",
};

function roleLabel(role: Role): string {
  return t(roleMessages[role] ?? "admin.users.roleCustomer");
}

interface UserFormValues {
  id: string;
  name: string;
  phone: string;
  role: Role;
  cityId: string;
  businessId: string;
  active: boolean;
}

function UserEditor({ user, cities, businesses, open, onOpenChange, onSaved }: {
  user?: AdminUser;
  cities: City[];
  businesses: BusinessDetail[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  return <AdminFormDrawer<UserFormValues>
    key={`${user?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={user ? t("admin.users.edit") : t("admin.users.add")}
    description={t("admin.users.description")}
    submitLabel={user ? t("admin.common.save") : t("admin.users.create")}
    initialValues={{
      id: user?.id ?? "",
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      role: user?.role === "guest" ? "customer" : user?.role ?? "customer",
      cityId: user?.cityId ?? cities[0]?.id ?? "",
      businessId: user?.businessId ?? "",
      active: user?.active !== false,
    }}
    validate={(values) => ({
      ...(!values.name.trim() ? { name: t("admin.common.name") } : {}),
      ...(!values.phone.trim() ? { phone: t("admin.users.phone") } : {}),
      ...(!values.cityId ? { cityId: t("admin.common.city") } : {}),
    })}
    onSubmit={async (values) => {
      try {
        if (values.id) {
          await adminService.updateUser(values.id, {
            name: values.name.trim(),
            phone: values.phone.trim(),
            role: values.role,
            cityId: values.cityId,
            businessId: values.businessId || null,
            active: values.active,
          });
        } else {
          await adminService.createUser({
            name: values.name.trim(),
            phone: values.phone.trim(),
            role: values.role,
            cityId: values.cityId,
            businessId: values.businessId || null,
          });
        }
      } catch (reason) {
        throw new Error(adminErrorMessage(reason));
      }
      showToast({ title: t("admin.users.savedToast"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <AdminTextInput label={t("admin.common.name")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
    <AdminTextInput label={t("admin.users.phone")} value={values.phone} onChange={(phone) => patch({ phone })} error={errors.phone} required dir="ltr" />
    <AdminSearchableSelect
      label={t("admin.common.role")}
      value={values.role}
      options={(["customer", "business", "staff"] as Role[]).map((role) => ({ value: role, label: roleLabel(role) }))}
      onChange={(role) => patch({ role: role as Role })}
    />
    <AdminSearchableSelect
      label={t("admin.common.city")}
      value={values.cityId}
      options={cities.map((city) => ({ value: city.id, label: city.name }))}
      onChange={(cityId) => patch({ cityId })}
      error={errors.cityId}
    />
    <AdminSearchableSelect
      label={t("admin.users.linkedBusiness")}
      value={values.businessId || null}
      placeholder={t("admin.users.noBusiness")}
      options={businesses.map((business) => ({ value: business.id, label: business.name }))}
      onChange={(businessId) => patch({ businessId: businessId ?? "" })}
    />
    {user ? <AdminSwitch label={t("admin.common.active")} checked={values.active} onChange={(active) => patch({ active })} /> : null}
  </div>}
  </AdminFormDrawer>;
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex flex-col gap-2">
    <h3 className="text-xs font-extrabold text-[var(--admin-muted)]">{title}</h3>
    {children}
  </section>;
}

function UserFavorites({ userId, businesses }: { userId: string; businesses: BusinessDetail[] }) {
  const resource = useAdminData(`admin-user-favorites:${userId}`, () => adminService.getUserFavorites(userId));
  if (resource.loading && !resource.data) return <p className="text-xs text-[var(--admin-muted)]">{t("admin.common.loading")}…</p>;
  if (resource.error) return <p className="text-xs text-[var(--admin-red)]">{t("admin.common.error")}</p>;
  const favorites = resource.data ?? [];
  if (!favorites.length) return <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.users.noFavorites")}</p>;
  return <div className="flex flex-wrap gap-2">
    {favorites.map((businessId) => {
      const business = businesses.find((item) => item.id === businessId);
      return <AdminBadge key={businessId} tone="primary">{business?.name ?? businessId}</AdminBadge>;
    })}
  </div>;
}

function UserDetail({ user, bookings, reviews, businesses, cities }: {
  user: AdminUser;
  bookings: Booking[];
  reviews: AdminReview[];
  businesses: BusinessDetail[];
  cities: City[];
}) {
  const navigate = useNavigate();
  const business = businesses.find((item) => item.id === user.businessId);
  const userBookings = bookings
    .filter((booking) => booking.customerId === user.id || (user.phone && booking.customerPhone === user.phone))
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const city = cities.find((item) => item.id === user.cityId);
  const userReviews = reviews.filter((review) => review.customerId === user.id);
  return <div className="flex flex-col gap-5">
    <div className="flex items-center gap-3">
      <AdminAvatar name={user.name} id={user.id} />
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold">{user.name}</p>
        <p className="text-xs text-[var(--admin-muted)]" dir="ltr">{user.phone}</p>
      </div>
      <span className="ms-auto flex gap-2">
        <AdminBadge tone={roleTones[user.role] ?? "neutral"}>{roleLabel(user.role)}</AdminBadge>
        <AdminBadge tone={user.active !== false ? "success" : "danger"} dot>
          {user.active !== false ? t("admin.common.active") : t("admin.users.blocked")}
        </AdminBadge>
      </span>
    </div>
    <DetailSection title={t("admin.users.linkedBusiness")}>
      {business ? <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--admin-line)] p-3">
        <div>
          <p className="text-sm font-bold">{business.name}</p>
          <p className="mt-1 text-xs text-[var(--admin-muted)]">{business.address} · {city?.name ?? ""}</p>
        </div>
        <AdminButton tone="soft" size="sm" onClick={() => navigate(`/admin/businesses?detail=${business.id}`)}>
          {t("admin.common.view")}
        </AdminButton>
      </div> : <p className="text-xs text-[var(--admin-muted)]">{t("admin.users.noBusiness")}</p>}
    </DetailSection>
    <DetailSection title={t("admin.users.bookings")}>
      {userBookings.length === 0 ? <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.users.noBookings")}</p> : (
        <ul className="divide-y divide-[var(--admin-line)] rounded-lg border border-[var(--admin-line)]">
          {userBookings.slice(0, 8).map((booking) => <li key={booking.id} className="flex items-center gap-3 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold">{booking.businessName}</span>
              <span className="block text-[0.6875rem] text-[var(--admin-muted)]">{formatJalaliDate(booking.startsAt)} · {booking.serviceName}</span>
            </span>
            <AdminBadge tone="neutral">{bookingStatusLabel(booking.status)}</AdminBadge>
            <span className="text-xs font-bold">{formatNumber(booking.paidTotal)}</span>
          </li>)}
        </ul>
      )}
    </DetailSection>
    <DetailSection title={t("admin.users.reviews")}>
      {userReviews.length === 0 ? <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.users.noReviews")}</p> : (
        <ul className="flex flex-col gap-2">
          {userReviews.slice(0, 8).map((review) => <li key={review.id} className="rounded-lg border border-[var(--admin-line)] p-3">
            <p className="flex items-center justify-between gap-2 text-xs font-bold">
              <span>{review.businessName}</span>
              <AdminBadge tone={review.hidden ? "danger" : "warning"}>{formatNumber(review.rating)} از {formatNumber(5)}</AdminBadge>
            </p>
            <p className="mt-1.5 text-xs leading-6 text-[var(--admin-muted)]">{review.text}</p>
            <p className="mt-1 text-[0.6875rem] text-[var(--admin-muted)]">{formatJalaliDate(review.createdAt)}</p>
          </li>)}
        </ul>
      )}
    </DetailSection>
    <DetailSection title={t("admin.users.favorites")}>
      <UserFavorites userId={user.id} businesses={businesses} />
    </DetailSection>
    {user.createdAt ? <p className="text-[0.6875rem] text-[var(--admin-muted)]">{t("admin.users.joinedAt")}: {formatJalaliDate(user.createdAt)}</p> : null}
  </div>;
}

export function AdminUsers() {
  const resource = useAdminData("admin-users", () => Promise.all([
    adminService.getUsers(),
    adminService.getLocations(),
    adminService.getBusinesses(),
    adminService.getBookings(),
    adminService.getReviews(),
  ]));
  const [editing, setEditing] = useState<AdminUser>();
  const [open, setOpen] = useState(false);
  const { showToast } = useAdminToast();
  const [pendingBlock, setPendingBlock] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  return <AdminState resource={resource}>{([users, locations, businesses, bookings, reviews], reload) => {
    const openEditor = (user?: AdminUser) => { setEditing(user); setOpen(true); };
    const cityName = (cityId: string) => locations.cities.find((city) => city.id === cityId)?.name ?? cityId;
    const businessName = (user: AdminUser) => businesses.find((item) => item.id === user.businessId)?.name;
    const toggleBlock = async () => {
      if (!pendingBlock) return;
      setBusy(true);
      try {
        await adminService.updateUser(pendingBlock.id, { active: pendingBlock.active === false });
        showToast({ title: t("admin.users.savedToast"), tone: "success" });
        setPendingBlock(null);
        reload();
      } catch (reason) {
        showToast({ title: adminErrorMessage(reason), tone: "danger" });
        setPendingBlock(null);
      } finally {
        setBusy(false);
      }
    };
    const columns: AdminColumn<AdminUser>[] = [
      {
        key: "user",
        label: t("admin.common.name"),
        value: (user) => `${user.name} ${user.phone}`,
        render: (user) => <span className="flex items-center gap-2.5">
          <AdminAvatar name={user.name} id={user.id} />
          <span><span className="block font-bold">{user.name}</span><span className="block text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{user.phone}</span></span>
        </span>,
      },
      {
        key: "role",
        label: t("admin.common.role"),
        value: (user) => roleLabel(user.role),
        render: (user) => <AdminBadge tone={roleTones[user.role] ?? "neutral"}>{roleLabel(user.role)}</AdminBadge>,
      },
      { key: "city", label: t("admin.common.city"), value: (user) => cityName(user.cityId) },
      { key: "business", label: t("admin.users.business"), value: (user) => businessName(user) ?? "" },
      {
        key: "createdAt",
        label: t("admin.users.joinedAt"),
        value: (user) => user.createdAt ?? "",
        sortValue: (user) => user.createdAt ?? "",
        render: (user) => user.createdAt ? formatJalaliDate(user.createdAt) : "—",
        hideBelowXl: true,
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (user) => user.active === false ? "blocked" : "active",
        render: (user) => <AdminBadge tone={user.active === false ? "danger" : "success"} dot>{user.active === false ? t("admin.users.blocked") : t("admin.common.active")}</AdminBadge>,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.users.title")]}
        title={t("admin.users.title")}
        description={t("admin.users.description")}
        actions={<AdminButton onClick={() => openEditor()}><IconPlus className="icon-sm" />{t("admin.users.add")}</AdminButton>}
      />
      <DataTable<AdminUser>
        title={t("admin.users.title")}
        rows={users}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(user) => `${user.name} ${user.phone} ${cityName(user.cityId)} ${businessName(user) ?? ""}`}
        filters={[
          {
            key: "role",
            label: t("admin.common.role"),
            value: (user) => user.role,
            options: (["customer", "business", "staff", "admin"] as Role[]).map((role) => ({ value: role, label: roleLabel(role) })),
          },
          {
            key: "status",
            label: t("admin.common.status"),
            value: (user) => user.active === false ? "blocked" : "active",
            options: [
              { value: "active", label: t("admin.users.statusActive") },
              { value: "blocked", label: t("admin.users.statusBlocked") },
            ],
          },
          {
            key: "city",
            label: t("admin.common.city"),
            value: (user) => user.cityId,
            options: locations.cities.map((city) => ({ value: city.id, label: city.name })),
          },
        ]}
        actions={(user) => [
          { label: t("admin.users.edit"), icon: IconEdit, run: () => openEditor(user) },
          user.active === false
            ? { label: t("admin.users.unblock"), icon: IconCheck, run: () => setPendingBlock(user) }
            : { label: t("admin.users.block"), icon: IconBan, danger: true, run: () => setPendingBlock(user) },
        ]}
        detail={(user) => <UserDetail
          user={user}
          bookings={bookings}
          reviews={reviews}
          businesses={businesses}
          cities={locations.cities}
        />}
        detailTitle={(user) => `${user.name} · ${user.phone}`}
      />
      <UserEditor
        user={editing}
        cities={locations.cities}
        businesses={businesses}
        open={open}
        onOpenChange={setOpen}
        onSaved={() => { setOpen(false); reload(); }}
      />
      <AdminConfirmDialog
        open={pendingBlock !== null}
        onOpenChange={(next) => { if (!next) setPendingBlock(null); }}
        title={pendingBlock?.active === false ? t("admin.users.unblock") : t("admin.users.block")}
        description={pendingBlock ? `${pendingBlock.name} · ${pendingBlock.phone}` : ""}
        confirmLabel={pendingBlock?.active === false ? t("admin.users.unblock") : t("admin.users.block")}
        danger={pendingBlock?.active !== false}
        busy={busy}
        onConfirm={() => void toggleBlock()}
      >
        <p className="mt-3 text-xs leading-6 text-[var(--admin-muted)]">
          {pendingBlock?.active === false
            ? "کاربر دوباره فعال می‌شود و می‌تواند وارد حساب خود شود."
            : "کاربر مسدود می‌شود و امکان ورود و استفاده از حساب را نخواهد داشت. سوابق او حفظ می‌شود."}
        </p>
      </AdminConfirmDialog>
    </div>;
  }}</AdminState>;
}
