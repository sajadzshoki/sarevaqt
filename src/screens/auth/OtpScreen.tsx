import { IconMessageCircle, IconRefresh, IconShieldCheck } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { Button } from "@/components/base/Button";
import { Logo } from "@/components/base/Logo";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { requestSmsOtp, requestWebOtp } from "@/lib/otp";
import { homeForRole, loginPath, safeReturnTo } from "@/lib/routes";
import { clearPendingReferralCode, readPendingReferralCode } from "@/lib/referral";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService, referralService } from "@/services";

const emptyDigits = () => ["", "", "", ""];
const RESEND_SECONDS = 120;

export function OtpScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { replace } = useSession();
  const requestId = params.get("requestId") ?? "";
  const phone = params.get("phone") ?? "";
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  // REF-1: the referral code rides along with the OTP request (incl. resend).
  const referralCode = params.get("ref") ?? readPendingReferralCode();
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [smsConsent, setSmsConsent] = useState(false);
  const goBack = useBackOrHome();
  const code = digits.join("");
  const busyRef = useRef(false);
  useEffect(() => {
    busyRef.current = busy || verifying;
  }, [busy, verifying]);

  const complete = useCallback(async (result: Awaited<ReturnType<typeof authService.verifyOtp>>) => {
    replace(result.session);
    if (result.isNewUser) {
      const query = new URLSearchParams({ phone });
      if (returnTo) query.set("returnTo", returnTo);
      if (referralCode) query.set("ref", referralCode);
      // Customer onboarding remains only a city confirmation, never role selection.
      navigate(`/auth/role?${query.toString()}`);
    } else {
      // Existing account: apply a carried code best-effort; never block login.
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
  }, [navigate, phone, referralCode, replace, returnTo]);

  const verifyCode = useCallback(async (value: string) => {
    if (value.length !== 4 || busyRef.current) return;
    setVerifying(true);
    setError("");
    try {
      await complete(await Promise.resolve(authService.verifyOtp(requestId, value)));
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(t(message === "auth: invalid_otp" ? "auth.invalidOtp" : "auth.authError"));
      setDigits(emptyDigits());
    } finally {
      setVerifying(false);
    }
  }, [complete, requestId]);

  const resendRunning = seconds > 0;
  useEffect(() => {
    if (!resendRunning) return;
    const timer = window.setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendRunning]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void requestWebOtp(controller.signal).then((value) => { if (active && value) void verifyCode(value); });
    return () => { active = false; controller.abort(); };
  }, [verifyCode]);

  const enableSms = async () => {
    setSmsConsent(true);
    const value = await requestSmsOtp();
    if (value) void verifyCode(value);
    else setError(t("auth.smsUnavailable"));
  };

  if (!requestId || !phone) return <Navigate to={loginPath(returnTo)} replace />;

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (digits.some((digit) => !digit)) {
      setError(t("auth.invalidOtp"));
      return;
    }
    await verifyCode(code);
  };

  const resend = async () => {
    if (seconds > 0) return;
    setError("");
    setBusy(true);
    try {
      const request = await Promise.resolve(authService.requestOtp(phone));
      const query = new URLSearchParams({ requestId: request.requestId, phone });
      if (returnTo) query.set("returnTo", returnTo);
      if (referralCode) query.set("ref", referralCode);
      setParams(query);
      setDigits(emptyDigits());
      setSeconds(RESEND_SECONDS);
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
        <OtpCodeInput label={t("auth.otpLabel")} value={digits} onChange={(next) => { setDigits(next); setError(""); }} invalid={Boolean(error)} disabled={busy || verifying} autoFocus />
        <p className="flex items-center gap-2 text-small text-text-muted"><IconShieldCheck className="icon-md" aria-hidden="true" />{t("auth.autoVerify")}</p>
        {error ? <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">{error}</p> : null}
        <Button type="submit" size="lg" block disabled={busy || verifying || digits.some((digit) => !digit)}>
          {busy || verifying ? t("common.loading") : t("auth.verify")}
        </Button>
      </form>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="soft" size="sm" disabled={busy || seconds > 0} onClick={() => void resend()} iconStart={<IconRefresh className="icon-sm" aria-hidden="true" />}>
          {seconds > 0 ? t("auth.resendCountdown", { seconds: String(seconds) }) : t("auth.resend")}
        </Button>
        <Button variant="soft" size="sm" onClick={() => navigate(referralCode ? `/auth/login?${new URLSearchParams({ ...(returnTo ? { returnTo } : {}), ref: referralCode }).toString()}` : loginPath(returnTo))}>
          {t("auth.changePhone")}
        </Button>
      </div>
      {!smsConsent ? (
        <Button variant="soft" size="sm" onClick={() => void enableSms()} iconStart={<IconMessageCircle className="icon-md" aria-hidden="true" />}>
          {t("auth.smsConsent")}
        </Button>
      ) : null}
    </section>
  );
}
