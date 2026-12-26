import { useState, type FormEvent } from "react";
import { IconBriefcase, IconUser } from "@tabler/icons-react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/base/Button";
import { BusinessModeSelect } from "@/components/profile/BusinessModeSelect";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { homeForRole, loginPath, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService } from "@/services";
import type { BusinessMode, OnboardingRole } from "@/types/models";

export function RoleScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { replace } = useSession();
  const phone = params.get("phone") ?? "";
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const [role, setRole] = useState<OnboardingRole>("customer");
  const [mode, setMode] = useState<BusinessMode>("booking");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const goBack = useBackOrHome();

  if (!phone) return <Navigate to={loginPath(returnTo)} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await Promise.resolve(authService.completeOnboarding(phone, role, mode));
      replace(result.session);
      if (result.session.role === "business" && !result.session.businessId) {
        navigate("/business/new");
      } else {
        navigate(returnTo || homeForRole(result.session.role));
      }
    } catch {
      setError(t("auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("auth.roleTitle")} onBack={goBack} titleClassName="text-center" />
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <div className="grid grid-cols-2 gap-2" aria-label={t("auth.roleTitle")}>
          <Button
            variant={role === "customer" ? "primary" : "soft"}
            aria-pressed={role === "customer"}
            onClick={() => setRole("customer")}
            iconStart={<IconUser className="icon-md" aria-hidden="true" />}
          >
            {t("auth.roleCustomer")}
          </Button>
          <Button
            variant={role === "business" ? "primary" : "soft"}
            aria-pressed={role === "business"}
            onClick={() => setRole("business")}
            iconStart={<IconBriefcase className="icon-md" aria-hidden="true" />}
          >
            {t("auth.roleBusiness")}
          </Button>
        </div>
        {role === "business" ? <BusinessModeSelect value={mode} onChange={setMode} /> : null}
        {role === "business" ? (
          <p className="text-small text-text-muted">{t("businessMode.onboardingHint")}</p>
        ) : null}
        {error ? (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" block disabled={busy}>
          {busy ? t("common.loading") : t("auth.continue")}
        </Button>
      </form>
      <p className="text-center text-small text-text-muted">{t("auth.roleHint")}</p>
    </section>
  );
}
