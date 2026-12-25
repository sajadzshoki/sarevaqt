import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { homeForRole, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService } from "@/services";

type Method = "otp" | "password";

export function LoginScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const { replace } = useSession();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
        const query = new URLSearchParams({
          requestId: request.requestId,
          phone: normalizePhone(phone),
        });
        if (returnTo) query.set("returnTo", returnTo);
        navigate(`/auth/otp?${query.toString()}`);
      } else {
        const result = await Promise.resolve(authService.loginWithPassword(phone, password));
        replace(result.session);
        navigate(returnTo || homeForRole(result.session.role));
      }
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(
        t(
          code === "auth: invalid_credentials" || code === "auth: account_not_found"
            ? "auth.invalidCredentials"
            : "auth.authError",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        title={t("auth.loginTitle")}
        description={t("auth.loginSubtitle")}
        onBack={goBack}
        titleClassName="text-center"
      />
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Input
          label={t("auth.phoneLabel")}
          placeholder={t("auth.phonePlaceholder")}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
        />
        {method === "password" ? (
          <Input
            label={t("auth.passwordLabel")}
            placeholder={t("auth.passwordPlaceholder")}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            dir="ltr"
          />
        ) : null}
        {error ? (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" block disabled={busy}>
          {busy
            ? t("common.loading")
            : method === "otp"
              ? t("auth.sendOtp")
              : t("auth.loginWithPassword")}
        </Button>
      </form>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={method === "otp" ? "primary" : "soft"}
          size="sm"
          onClick={() => {
            setMethod("otp");
            setError("");
          }}
        >
          {t("auth.otpMethod")}
        </Button>
        <Button
          variant={method === "password" ? "primary" : "soft"}
          size="sm"
          onClick={() => {
            setMethod("password");
            setError("");
          }}
        >
          {t("auth.passwordMethod")}
        </Button>
      </div>
      <p className="text-center text-small text-text-muted">{t("auth.roleHint")}</p>
    </section>
  );
}
