import { IconMessageCircle, IconRefresh } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { Button } from "@/components/base/Button";
import { Logo } from "@/components/base/Logo";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { homeForRole, loginPath, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService } from "@/services";

const emptyDigits = () => ["", "", "", ""];

export function OtpScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { replace } = useSession();
  const requestId = params.get("requestId") ?? "";
  const phone = params.get("phone") ?? "";
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const goBack = useBackOrHome();
  const code = digits.join("");

  if (!requestId || !phone) return <Navigate to={loginPath(returnTo)} replace />;

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (digits.some((digit) => !digit)) {
      setError(t("auth.invalidOtp"));
      return;
    }
    setBusy(true);
    try {
      const result = await Promise.resolve(authService.verifyOtp(requestId, code));
      replace(result.session);
      if (result.isNewUser) {
        const query = new URLSearchParams({ phone });
        if (returnTo) query.set("returnTo", returnTo);
        navigate(`/auth/role?${query.toString()}`);
      } else {
        navigate(returnTo || homeForRole(result.session.role));
      }
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(t(message === "auth: invalid_otp" ? "auth.invalidOtp" : "auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setBusy(true);
    try {
      const request = await Promise.resolve(authService.requestOtp(phone));
      const query = new URLSearchParams({ requestId: request.requestId, phone });
      if (returnTo) query.set("returnTo", returnTo);
      setParams(query);
      setDigits(emptyDigits());
    } catch {
      setError(t("auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("auth.otpTitle")} onBack={goBack} showNotifications={false} titleClassName="text-center" />
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo />
        <span className="rounded-full bg-surface-2 p-3 text-primary"><IconMessageCircle className="icon-lg" aria-hidden="true" /></span>
        <p className="text-body text-text-muted">{t("auth.otpSubtitle", { phone })}</p>
      </div>
      <form className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5 shadow-card" onSubmit={verify}>
        <OtpCodeInput label={t("auth.otpLabel")} value={digits} onChange={(next) => { setDigits(next); setError(""); }} invalid={Boolean(error)} disabled={busy} autoFocus />
        {error ? <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">{error}</p> : null}
        <Button type="submit" size="lg" block disabled={busy || digits.some((digit) => !digit)}>
          {busy ? t("common.loading") : t("auth.verify")}
        </Button>
      </form>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="soft" size="sm" disabled={busy} onClick={() => void resend()} iconStart={<IconRefresh className="icon-sm" aria-hidden="true" />}>
          {t("auth.resend")}
        </Button>
        <Button variant="soft" size="sm" onClick={() => navigate(loginPath(returnTo))}>
          {t("auth.changePhone")}
        </Button>
      </div>
    </section>
  );
}
