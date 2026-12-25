import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { homeForRole, loginPath, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService } from "@/services";

export function OtpScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { replace } = useSession();
  const requestId = params.get("requestId") ?? "";
  const phone = params.get("phone") ?? "";
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const goBack = useBackOrHome();

  if (!requestId || !phone) return <Navigate to={loginPath(returnTo)} replace />;

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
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
      setCode("");
    } catch {
      setError(t("auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        title={t("auth.otpTitle")}
        description={t("auth.otpSubtitle", { phone })}
        onBack={goBack}
        titleClassName="text-center"
      />
      <form className="flex flex-col gap-4" onSubmit={verify}>
        <Input
          label={t("auth.otpLabel")}
          placeholder={t("auth.otpPlaceholder")}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          dir="ltr"
        />
        {error ? (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" block disabled={busy || code.length !== 4}>
          {busy ? t("common.loading") : t("auth.verify")}
        </Button>
      </form>
      <div className="flex flex-col gap-2">
        <Button variant="soft" size="sm" disabled={busy} onClick={resend}>
          {t("auth.resend")}
        </Button>
        <Button variant="soft" size="sm" onClick={() => navigate(loginPath(returnTo))}>
          {t("auth.changePhone")}
        </Button>
      </div>
    </section>
  );
}
