import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { BusinessModeSettings } from "@/components/profile/BusinessModeSettings";
import { PageHeader } from "@/components/profile/PageHeader";
import { useSession } from "@/composables/session";
import { authService } from "@/services";
import { t } from "@/i18n";
import type { Theme } from "@/lib/useTheme";

interface SettingsScreenProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export function SettingsScreen({ theme, onToggleTheme }: SettingsScreenProps) {
  const navigate = useNavigate();
  const { session, update } = useSession();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!password) {
      setError(t("profile.settings.passwordRequired"));
      return;
    }
    if (password !== confirmation) {
      setError(t("profile.settings.passwordMismatch"));
      return;
    }
    const phone = session.phone;
    if (!phone) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setBusy(true);
    try {
      await Promise.resolve().then(() => authService.setPassword(phone, password));
      update({ passwordSet: true });
      setPassword("");
      setConfirmation("");
      setSaved(true);
    } catch {
      setError(t("profile.settings.passwordError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-col gap-5 p-4 pb-nav pt-safe">
      <PageHeader
        title={t("profile.settings.title")}
        description={t("profile.settings.description")}
        onBack={() => navigate("/profile")}
      />
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t("profile.settings.themeLabel")}</h2>
        <div className="flex items-center justify-between gap-3">
          <span className="text-body text-text-muted">
            {t(theme === "dark" ? "profile.settings.dark" : "profile.settings.light")}
          </span>
          <Button variant="soft" size="sm" onClick={onToggleTheme}>
            {t(theme === "dark" ? "profile.settings.light" : "profile.settings.dark")}
          </Button>
        </div>
      </Card>
      <Card className="flex flex-col gap-4 p-4">
        <div>
          <h2 className="text-section text-text">{t("profile.settings.passwordTitle")}</h2>
          <p className="mt-1 text-small text-text-muted">{t("profile.settings.passwordDescription")}</p>
        </div>
        {!session.passwordSet ? (
          <form className="flex flex-col gap-4" onSubmit={savePassword}>
            <Input
              label={t("profile.settings.newPasswordLabel")}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              dir="ltr"
            />
            <Input
              label={t("profile.settings.confirmPasswordLabel")}
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              dir="ltr"
            />
            <p className="text-small text-text-muted">{t("profile.settings.passwordHint")}</p>
            <Button type="submit" block disabled={busy}>
              {busy ? t("common.loading") : t("profile.settings.setPassword")}
            </Button>
          </form>
        ) : (
          <p role="status" className="text-small text-success">
            {t("profile.settings.passwordConfigured")}
          </p>
        )}
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("profile.settings.passwordSaved")}</p> : null}
      </Card>
      {session.role === "business" && session.businessId ? (
        <BusinessModeSettings businessId={session.businessId} />
      ) : null}
    </main>
  );
}
