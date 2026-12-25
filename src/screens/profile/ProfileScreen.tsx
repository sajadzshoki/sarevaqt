import {
  IconChevronLeft,
  IconHeart,
  IconMapPin,
  IconMessageCircle,
  IconSettings,
} from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { ListRow } from "@/components/base/ListRow";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { PageHeader } from "@/components/profile/PageHeader";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";

const roleMessage: Record<string, MessageKey> = {
  customer: "profile.roleCustomer",
  business: "profile.roleBusiness",
  staff: "profile.roleStaff",
  admin: "profile.roleAdmin",
  guest: "profile.roleCustomer",
};

export function ProfileScreen() {
  const navigate = useNavigate();
  const { session, update, logout } = useSession();
  const [error, setError] = useState("");

  const signOut = async () => {
    setError("");
    try {
      await logout();
      navigate("/auth/login");
    } catch {
      setError(t("auth.authError"));
    }
  };

  const links = [
    { to: "/profile/favorites", label: t("profile.favorites.title"), icon: IconHeart },
    { to: "/profile/reviews", label: t("profile.reviews.title"), icon: IconMessageCircle },
    { to: "/profile/location", label: t("profile.location.title"), icon: IconMapPin },
    { to: "/settings", label: t("profile.settings.title"), icon: IconSettings },
  ];

  return (
    <main className="flex flex-col gap-5 p-4 pb-nav pt-safe">
      <PageHeader title={t("profile.title")} description={t("profile.subtitle")} />
      <Card className="flex flex-col items-center gap-4 p-4">
        <AvatarUpload value={session.avatarUrl} onChange={(avatarUrl) => update({ avatarUrl })} />
        <div className="text-center">
          <h2 className="text-title text-text">{session.name || t("profile.defaultName")}</h2>
          {session.phone ? <p dir="ltr" className="mt-1 text-small text-text-muted">{session.phone}</p> : null}
          <p className="mt-1 text-small text-text-muted">{t(roleMessage[session.role] ?? "profile.roleCustomer")}</p>
        </div>
      </Card>
      <nav aria-label={t("profile.title")} className="flex flex-col gap-2">
        {links.map(({ to, label, icon: LinkIcon }) => (
          <Link key={to} to={to} className="block rounded-lg focus-ring">
            <ListRow
              leading={<LinkIcon className="icon-lg text-primary" aria-hidden="true" />}
              title={label}
              subtitle=""
              trailing={<IconChevronLeft className="icon-md text-text-muted" aria-hidden="true" />}
            />
          </Link>
        ))}
      </nav>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      <Button variant="soft" block onClick={signOut}>
        {t("auth.logout")}
      </Button>
    </main>
  );
}
