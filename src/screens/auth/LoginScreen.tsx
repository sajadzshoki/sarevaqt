import { IconArrowLeft, IconKey, IconMessageCircle } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ReferralCodeField } from "@/components/auth/ReferralCodeField";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { Logo } from "@/components/base/Logo";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { homeForRole, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { clearPendingReferralCode, readPendingReferralCode, savePendingReferralCode } from "@/lib/referral";
import { authService, referralService } from "@/services";

type Method = "otp" | "password";

export function LoginScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const { replace } = useSession();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  // REF-1: prefilled from an invite link (?ref=) or the pending code captured
  // on any route; editable and always optional.
  const [referralCode, setReferralCode] = useState(() => params.get("ref") ?? readPendingReferralCode());
  const [method, setMethod] = useState<Method>("otp");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const goBack = useBackOrHome();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!isValidPhone(phone)) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setBusy(true);
    try {
      if (method === "otp") {
        const request = await Promise.resolve(authService.requestOtp(phone));
        const query = new URLSearchParams({ requestId: request.requestId, phone: normalizePhone(phone) });
        if (returnTo) query.set("returnTo", returnTo);
        if (referralCode) {
          query.set("ref", referralCode);
          savePendingReferralCode(referralCode);
        }
        navigate(`/auth/otp?${query.toString()}`);
      } else {
        const result = await Promise.resolve(authService.loginWithPassword(phone, password));
        replace(result.session);
        // REF-1: apply a login-flow code best-effort after authentication;
        // any rule failure is silent here (the field preview already spoke)
        // and never blocks the login that just succeeded.
        if (referralCode) {
          try {
            await Promise.resolve(referralService.applyCode(referralCode));
            clearPendingReferralCode();
          } catch {
            // Keep the pending code for the next successful login attempt.
          }
        }
        navigate(returnTo || homeForRole(result.session.role));
      }
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "auth: invalid_credentials" || code === "auth: account_not_found" ? "auth.invalidCredentials" : "auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("auth.loginTitle")} onBack={goBack} showNotifications={false} titleClassName="text-center" />
      <div className="flex justify-center"><Logo /></div>
      <form className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card" onSubmit={submit}>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("auth.loginMethod")}>
          <Button type="button" variant={method === "otp" ? "primary" : "soft"} size="sm" iconStart={<IconMessageCircle className="icon-md" aria-hidden="true" />} onClick={() => { setMethod("otp"); setError(""); }}>
            {t("auth.otpMethod")}
          </Button>
          <Button type="button" variant={method === "password" ? "primary" : "soft"} size="sm" iconStart={<IconKey className="icon-md" aria-hidden="true" />} onClick={() => { setMethod("password"); setError(""); }}>
            {t("auth.passwordMethod")}
          </Button>
        </div>
        <Input
          label={t("auth.phoneLabel")}
          placeholder={t("auth.phonePlaceholder")}
          value={phone}
          onChange={(event) => setPhone(normalizePhone(event.target.value).replace(/\D/g, "").slice(0, 11))}
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          maxLength={11}
        />
        {method === "password" ? <Input label={t("auth.passwordLabel")} placeholder={t("auth.passwordPlaceholder")} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" dir="ltr" /> : null}
        <ReferralCodeField value={referralCode} onChange={setReferralCode} />
        {error ? <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">{error}</p> : null}
        <Button type="submit" size="lg" block disabled={busy} iconEnd={<IconArrowLeft className="icon-md" aria-hidden="true" />}>
          {busy ? t("common.loading") : method === "otp" ? t("auth.sendOtp") : t("auth.loginWithPassword")}
        </Button>
      </form>
      <p className="text-center text-small text-text-muted">{t("auth.roleHint")}</p>
    </section>
  );
}
