import { IconShieldCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { safeReturnTo } from "@/lib/routes";
import { authService } from "@/services";

const emptyDigits = () => ["", "", "", ""];
const isMockMode = import.meta.env.MODE === "mock" || import.meta.env.MODE === "development";

export function AdminLoginScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo(params.get("returnTo"), "/admin");
  const { replace } = useSession();
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [password, setPassword] = useState("");
  const [requestId, setRequestId] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const code = digits.join("");

  const sendOtp = async () => {
    setError("");
    setMessage("");
    if (!isValidPhone(phone)) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setBusy(true);
    try {
      const request = await Promise.resolve(authService.requestOtp(phone));
      setRequestId(request.requestId);
      setDemoCode(isMockMode ? request.demoCode ?? "" : "");
      setDigits(emptyDigits());
      setMessage(t("admin.login.otpSent"));
    } catch {
      setError(t("auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!requestId || digits.some((digit) => !digit) || !password || !isValidPhone(phone)) {
      setError(t("admin.login.required"));
      return;
    }
    setBusy(true);
    try {
      const result = await Promise.resolve(authService.loginAdmin({
        requestId,
        phone: normalizePhone(phone),
        code,
        password,
      }));
      replace(result.session);
      navigate(returnTo, { replace: true });
    } catch (reason) {
      const codeName = reason instanceof Error ? reason.message : "";
      setError(t(
        codeName === "auth: invalid_otp"
          ? "auth.invalidOtp"
          : codeName === "auth: invalid_credentials" || codeName === "auth: account_not_found"
            ? "auth.invalidCredentials"
            : "auth.authError",
      ));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-surface-2 p-3 text-primary"><IconShieldCheck className="icon-lg" aria-hidden="true" /></span>
        <div>
          <h1 className="text-title text-text">{t("admin.login.title")}</h1>
          <p className="mt-2 text-body text-text-muted">{t("admin.login.subtitle")}</p>
        </div>
      </div>
      {isMockMode ? (
        <div className="rounded-md bg-info-bg p-3 text-small text-info" aria-label={t("dev.label")}>
          <p>{t("dev.adminPhone")}</p>
          <p>{t("dev.adminPassword")}</p>
          <p>{t("dev.testOtp")}</p>
        </div>
      ) : null}
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Input
          label={t("admin.login.phone")}
          value={phone}
          onChange={(event) => { setPhone(event.target.value); setRequestId(""); setDemoCode(""); setDigits(emptyDigits()); }}
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
        />
        <Button type="button" variant="soft" onClick={() => void sendOtp()} disabled={busy}>
          {t("admin.login.sendOtp")}
        </Button>
        {message ? <p role="status" className="text-small text-success">{message}</p> : null}
        {isMockMode && demoCode ? <p className="text-small text-text-muted">{t("admin.login.demoCode", { code: demoCode })}</p> : null}
        <OtpCodeInput label={t("admin.login.otp")} value={digits} onChange={(next) => { setDigits(next); setError(""); }} disabled={busy} invalid={Boolean(error)} />
        <Input
          label={t("admin.login.password")}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          dir="ltr"
        />
        {error ? <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">{error}</p> : null}
        <Button type="submit" block size="lg" disabled={busy || !requestId || digits.some((digit) => !digit) || !password}>
          {busy ? t("common.loading") : t("admin.login.submit")}
        </Button>
      </form>
    </section>
  );
}
