import {
  IconBell,
  IconBriefcase,
  IconCalendarEvent,
  IconChevronLeft,
  IconEdit,
  IconFileText,
  IconGift,
  IconHeart,
  IconHeadset,
  IconInfoCircle,
  IconLock,
  IconMapPin,
  IconMessageCircle,
  IconMoon,
  IconStar,
  IconShieldCheck,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Avatar } from "@/components/base/Avatar";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { Switch } from "@/components/base/Switch";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { PageHeader } from "@/components/profile/PageHeader";
import { useAppointments } from "@/composables/useAppointments";
import { useFavorites } from "@/composables/favorites";
import { useSession } from "@/composables/session";
import { useNotifications } from "@/composables/useNotifications";
import { t, type MessageKey } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { loginPath } from "@/lib/routes";
import type { Theme } from "@/lib/useTheme";

const roleMessage: Record<string, MessageKey> = {
  customer: "profile.roleCustomer",
  business: "profile.roleBusiness",
  staff: "profile.roleStaff",
  admin: "profile.roleAdmin",
  guest: "profile.roleCustomer",
};

function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-section text-text">{title}</h2>
      <Card className="overflow-hidden p-1">
        <div className="flex flex-col divide-y divide-border">{children}</div>
      </Card>
    </section>
  );
}

interface ProfileScreenProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export function ProfileScreen({ theme, onToggleTheme }: ProfileScreenProps) {
  const navigate = useNavigate();
  const { session, update, logout } = useSession();
  const { favorites } = useFavorites();
  const { bookings, reviews, loading } = useAppointments();
  const { hasUnread } = useNotifications();
  const [error, setError] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(session.avatarUrl ?? null);

  const signOut = async () => {
    setError("");
    try {
      await logout();
      navigate("/auth/login");
    } catch {
      setError(t("auth.authError"));
    }
  };

  const startEdit = () => {
    if (!editing) {
      setName(session.name ?? "");
      setAvatarUrl(session.avatarUrl ?? null);
    }
    setEditing((current) => !current);
  };

  const cancelEdit = () => {
    setName(session.name ?? "");
    setAvatarUrl(session.avatarUrl ?? null);
    setEditing(false);
  };

  const saveEdit = () => {
    update({ name: name.trim() || undefined, avatarUrl });
    setEditing(false);
  };

  const openBusinessPanel = () => {
    if (session.role === "business" && session.businessId) {
      navigate("/business");
      return;
    }
    if (session.role === "staff" && session.businessId) {
      navigate(`/business/${encodeURIComponent(session.businessId)}/manage/schedule`);
      return;
    }
    if (!session.phone || !session.userId) {
      navigate(loginPath("/business/new"));
      return;
    }
    navigate("/business/new");
  };

  const linkRow = (to: string, icon: Icon, title: string, subtitle: ReactNode, dot = false) => {
    const RowIcon = icon;
    return (
      <Link key={to} to={to} className="block focus-ring">
        <ListRow
          flat
          leading={<span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><RowIcon className="icon-lg text-primary" aria-hidden="true" /></span>}
          title={title}
          subtitle={subtitle}
          trailing={<>{dot ? <span className="size-2 rounded-full bg-danger" aria-label={t("profile.account.unread")} /> : null}<IconChevronLeft className="icon-md text-text-muted" aria-hidden="true" /></>}
        />
      </Link>
    );
  };

  const staticRow = (key: string, icon: Icon, title: string, subtitle: ReactNode) => {
    const RowIcon = icon;
    return (
      <div key={key}>
        <ListRow
          flat
          leading={<span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><RowIcon className="icon-lg text-primary" aria-hidden="true" /></span>}
          title={title}
          subtitle={subtitle}
        />
      </div>
    );
  };

  const appointmentCount = loading ? t("common.loading") : t("profile.activity.appointmentsCount", { count: formatNumber(bookings.length) });
  const reviewCount = loading ? t("common.loading") : t("profile.activity.reviewsCount", { count: formatNumber(reviews.length) });
  const favoriteCount = t("profile.activity.favoritesCount", { count: formatNumber(favorites.size) });

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader title={t("profile.title")} />
        <Card className="flex items-center gap-3 p-4">
          <Avatar
            src={session.avatarUrl}
            userId={session.userId}
            name={session.name}
            phone={session.phone}
            size="lg"
            alt={t("profile.avatarPreview")}
            eager
            className="rounded-full"
          />
          <div className="min-w-0 flex-1 text-start">
            <h2 className="truncate text-section text-text">{session.name || t("profile.defaultName")}</h2>
            {session.phone ? <p className="mt-1 flex justify-start text-small text-text-muted"><span dir="ltr">{session.phone}</span></p> : null}
            <p className="mt-1 text-small text-text-muted">{t(roleMessage[session.role] ?? "profile.roleCustomer")}</p>
          </div>
          <Button variant="soft" size="sm" onClick={startEdit} iconStart={<IconEdit className="icon-sm" aria-hidden="true" />}>
            {t("profile.edit")}
          </Button>
        </Card>

        {editing ? (
          <Card className="flex flex-col gap-4 p-4">
            <AvatarUpload
              value={avatarUrl}
              onChange={setAvatarUrl}
              userId={session.userId}
              name={name}
              phone={session.phone}
            />
            <Input label={t("profile.editName")} value={name} onChange={(event) => setName(event.target.value)} />
            <div className="flex gap-2">
              <Button className="flex-1" onClick={saveEdit}>{t("common.save")}</Button>
              <Button className="flex-1" variant="soft" onClick={cancelEdit} iconStart={<IconX className="icon-md" aria-hidden="true" />}>
                {t("common.cancel")}
              </Button>
            </div>
          </Card>
        ) : null}

        <ProfileSection title={t("profile.activity.title")}>
          {linkRow("/appointments", IconCalendarEvent, t("profile.activity.appointments"), appointmentCount)}
          {linkRow("/profile/favorites", IconHeart, t("profile.activity.favorites"), favoriteCount)}
          {linkRow("/profile/reviews", IconStar, t("profile.activity.reviews"), reviewCount)}
          {linkRow("/profile/feedback", IconMessageCircle, t("feedback.title"), t("feedback.description"))}
          {session.role === "customer" ? linkRow("/profile/offers", IconGift, t("offers.title"), t("offers.description")) : null}
        </ProfileSection>

        <ProfileSection title={t("profile.account.title")}>
          {linkRow("/profile/location", IconMapPin, t("profile.account.location"), session.addressText || t("profile.account.locationEmpty"))}
          {linkRow("/settings", IconLock, t("profile.account.password"), session.passwordSet ? t("profile.account.passwordSet") : t("profile.account.passwordEmpty"))}
          {linkRow("/profile/notifications", IconBell, t("common.notifications"), hasUnread ? t("profile.account.unreadCount") : t("profile.account.notificationsEmpty"), hasUnread)}
        </ProfileSection>

        <ProfileSection title={t("profile.program.title")}>
          <div>
            <ListRow
              flat
              leading={<span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><IconMoon className="icon-lg text-primary" aria-hidden="true" /></span>}
              title={t("profile.program.theme")}
              subtitle={t(theme === "dark" ? "profile.settings.dark" : "profile.settings.light")}
              trailing={<Switch checked={theme === "dark"} onChange={onToggleTheme} label={t("profile.program.theme")} />}
            />
          </div>
          {staticRow("support", IconHeadset, t("profile.program.support"), t("profile.program.supportHint"))}
          {linkRow("/profile/content/about", IconInfoCircle, t("content.about"), t("profile.program.aboutHint"))}
          {linkRow("/profile/whats-new", IconStar, t("versions.whatsNew"), t("versions.whatsNewHint"))}
          {linkRow("/profile/content/terms", IconFileText, t("content.terms"), t("content.termsHint"))}
          {linkRow("/profile/content/privacy", IconShieldCheck, t("content.privacy"), t("content.privacyHint"))}
        </ProfileSection>

        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><IconBriefcase className="icon-lg text-primary" aria-hidden="true" /></span>
            <div>
              <h2 className="text-section text-text">{t("profile.businessPanel.title")}</h2>
              <p className="text-small text-text-muted">{t("profile.businessPanel.subtitle")}</p>
            </div>
          </div>
          <Button block onClick={openBusinessPanel} iconEnd={<IconChevronLeft className="icon-md" aria-hidden="true" />}>
            {t(session.role === "business" || session.role === "staff" ? "profile.businessPanel.open" : "profile.businessPanel.create")}
          </Button>
        </Card>

        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {confirmLogout ? (
          <Card role="alertdialog" aria-label={t("profile.logoutConfirmTitle")} className="flex flex-col gap-3 border-danger p-4">
            <p className="text-body text-text">{t("profile.logoutConfirmDescription")}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="soft" onClick={() => void signOut()}>{t("profile.logoutConfirm")}</Button>
              <Button variant="soft" onClick={() => setConfirmLogout(false)}>{t("common.cancel")}</Button>
            </div>
          </Card>
        ) : (
          <Button variant="soft" block className="border-danger bg-danger-bg text-danger" onClick={() => setConfirmLogout(true)}>
            {t("auth.logout")}
          </Button>
        )}
      </main>
    </>
  );
}
