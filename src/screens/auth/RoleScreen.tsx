import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { ReferralCodeField } from "@/components/auth/ReferralCodeField";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { PageHeader } from "@/components/base/PageHeader";
import { Select } from "@/components/base/Select";
import { useSession } from "@/composables/session";
import { useLocations } from "@/composables/useLocations";
import { t } from "@/i18n";
import { clearPendingReferralCode, readPendingReferralCode } from "@/lib/referral";
import { homeForRole, loginPath, safeReturnTo } from "@/lib/routes";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { authService } from "@/services";

/** Post-verification customer details; business registration is a separate explicit action. */
export function RoleScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { replace } = useSession();
  const phone = params.get("phone") ?? "";
  const returnTo = safeReturnTo(params.get("returnTo"), "");
  const { cities, loading, error: locationError, reload } = useLocations("tehran");
  const [cityId, setCityId] = useState("tehran");
  const [name, setName] = useState("");
  const [referralCode, setReferralCode] = useState(() => params.get("ref") ?? readPendingReferralCode());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const goBack = useBackOrHome();

  if (!phone) return <Navigate to={loginPath(returnTo)} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await Promise.resolve(authService.completeOnboarding(phone, "customer", undefined, referralCode || undefined));
      clearPendingReferralCode();
      replace({
        ...result.session,
        name: name.trim(),
        cityId,
        citySelected: true,
        neighborhoodId: null,
      });
      navigate(returnTo || homeForRole(result.session.role));
    } catch {
      setError(t("auth.authError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("profile.location.title")} onBack={goBack} titleClassName="text-center" />
      <form className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card" onSubmit={submit}>
        <Input label={t("profile.location.fullNameLabel")} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        <ReferralCodeField value={referralCode} onChange={setReferralCode} />
        <Select label={t("profile.location.cityLabel")} options={cities.map((city) => ({ value: city.id, label: city.name }))} value={cityId} onChange={setCityId} />
        {locationError ? <Button type="button" variant="soft" onClick={reload}>{t("common.retry")}</Button> : null}
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        <Button type="submit" block disabled={busy || loading}>{busy ? t("common.loading") : t("common.save")}</Button>
        <Button type="button" block variant="soft" onClick={() => navigate(returnTo || homeForRole("customer"))}>{t("common.cancel")}</Button>
      </form>
    </section>
  );
}
