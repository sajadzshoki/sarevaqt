import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { BusinessModeSettings } from "@/components/profile/BusinessModeSettings";
import { PageHeader } from "@/components/profile/PageHeader";
import { useSession } from "@/composables/session";
import { authService } from "@/services";
import { t } from "@/i18n";
import { formatDigits } from "@/lib/format";

const emptyDigits = () => ["", "", "", ""];

export function SettingsScreen() {
  const navigate = useNavigate();
  const { session, update } = useSession();
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [requestId, setRequestId] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const phone = session.phone ?? "";

  const sendOtp = async () => {
    setError("");
    setSaved(false);
    if (!phone) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setBusy(true);
    try {
      const request = await Promise.resolve(authService.requestPasswordOtp(phone));
      setRequestId(request.requestId);
      setDemoCode(request.demoCode ?? "");
      setDigits(emptyDigits());
    } catch {
      setError(t("profile.settings.otpError"));
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!requestId || digits.some((digit) => !digit)) {
      setError(t("profile.settings.otpRequired"));
      return;
    }
    if (!password) {
      setError(t("profile.settings.passwordRequired"));
      return;
    }
    if (password !== confirmation) {
      setError(t("profile.settings.passwordMismatch"));
      return;
    }
    if (!phone) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setBusy(true);
    try {
      await Promise.resolve().then(() => authService.setPassword({
        phone,
        requestId,
        code: digits.join(""),
        password,
        ...(session.passwordSet ? { currentPassword } : {}),
      }));
      update({ passwordSet: true });
      setDigits(emptyDigits());
      setRequestId("");
      setDemoCode("");
      setCurrentPassword("");
      setPassword("");
      setConfirmation("");
      setSaved(true);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "auth: invalid_otp" || code === "auth:invalid_otp"
        ? "auth.invalidOtp"
        : code === "auth: invalid_credentials" || code === "auth:invalid_credentials"
          ? "profile.settings.invalidCredentials"
          : "profile.settings.passwordError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("profile.settings.title")} onBack={() => navigate("/profile")} />
      <Card className="flex flex-col gap-4 p-4">
        <div>
          <h2 className="text-section text-text">{t("profile.settings.passwordTitle")}</h2>
          <p className="mt-1 text-small text-text-muted">{t("profile.settings.passwordDescription")}</p>
        </div>
        <p dir="ltr" className="text-start text-small text-text-muted">{phone || t("auth.invalidPhone")}</p>
        <Button variant="soft" onClick={() => void sendOtp()} disabled={busy || !phone}>
          {busy ? t("common.loading") : t(requestId ? "profile.settings.resendOtp" : "profile.settings.sendOtp")}
        </Button>
        {demoCode ? <p className="rounded-md bg-surface-2 p-3 text-small text-text-muted">{t("profile.settings.demoOtp", { code: formatDigits(demoCode) })}</p> : null}
        <form className="flex flex-col gap-4" onSubmit={savePassword}>
          <OtpCodeInput label={t("auth.otpLabel")} value={digits} onChange={(next) => { setDigits(next); setError(""); }} disabled={busy || !requestId} invalid={Boolean(error)} />
          {session.passwordSet ? (
            <Input label={t("profile.settings.currentPasswordLabel")} type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          ) : null}
          <Input label={t("profile.settings.newPasswordLabel")} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} helperText={t("profile.settings.passwordHint")} />
          <Input label={t("profile.settings.confirmPasswordLabel")} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
          {saved ? <p role="status" className="text-small text-success">{t("profile.settings.passwordSaved")}</p> : null}
          <Button type="submit" disabled={busy || !requestId}>{t("profile.settings.setPassword")}</Button>
        </form>
      </Card>
      {session.businessId ? <BusinessModeSettings businessId={session.businessId} /> : null}
    </main>
  );
}
