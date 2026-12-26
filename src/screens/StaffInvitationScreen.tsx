import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { PageHeader } from "@/components/base/PageHeader";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { loginPath } from "@/lib/routes";
import { staffInvitationService } from "@/services";
import type { StaffInvitationDetails } from "@/types/models";

const emptyDigits = () => ["", "", "", ""];

export function StaffInvitationScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requestId = params.get("requestId") ?? "";
  const { replace } = useSession();
  const [details, setDetails] = useState<StaffInvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState<"accepted" | "rejected" | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (!active) return undefined;
        setLoading(true);
        setError("");
        setDetails(null);
        return staffInvitationService.get(requestId);
      })
      .then((value) => { if (active && value) setDetails(value); })
      .catch(() => { if (active) setError(t("staffInvitation.invalid")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [requestId]);

  if (!requestId) return <Navigate to={loginPath()} replace />;

  const respond = async (decision: "accept" | "reject") => {
    const code = digits.join("");
    if (code.length !== 4 || digits.some((digit) => !digit)) {
      setError(t("auth.invalidOtp"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await staffInvitationService.respond({ requestId, code, decision });
      replace(result.session);
      setCompleted(decision === "accept" ? "accepted" : "rejected");
      setDetails((current) => current ? { ...current, status: decision === "accept" ? "active" : "rejected" } : current);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "staff:invalid_invitation" ? "auth.invalidOtp" : "staffInvitation.invalid"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("staffInvitation.title")} showNotifications={false} />
      {loading ? <p role="status" className="text-small text-text-muted">{t("common.loading")}</p> : null}
      {error && !details ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {details ? (
        <Card className="flex flex-col gap-4 p-4">
          <div>
            <h2 className="text-section text-text">{details.businessName}</h2>
            <p className="mt-1 text-small text-text-muted">{t("staffInvitation.description", { name: details.name, business: details.businessName })}</p>
            <p dir="ltr" className="mt-2 text-start text-small text-text-muted">{details.phone}</p>
          </div>
          <p className="text-small text-text-muted">{t("staffInvitation.status", { status: t(`manage.staffStatus.${details.status}`) })}</p>
          {completed ? (
            <div className="flex flex-col gap-3" role="status">
              <p className="text-small text-success">{t(completed === "accepted" ? "staffInvitation.accepted" : "staffInvitation.rejected")}</p>
              <Button onClick={() => navigate(completed === "accepted" && details ? `/business/${encodeURIComponent(details.businessId)}/manage/schedule` : "/profile")}>
                {t(completed === "accepted" ? "staffInvitation.openBusiness" : "staffInvitation.goProfile")}
              </Button>
            </div>
          ) : details.status === "invited" ? (
            <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void respond("accept"); }}>
              <OtpCodeInput
                label={t("auth.otpLabel")}
                value={digits}
                onChange={(next) => { setDigits(next); setError(""); }}
                disabled={busy}
                invalid={Boolean(error)}
                autoFocus
              />
              <p className="text-small text-text-muted">{t("staffInvitation.otpHint")}</p>
              {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
              <div className="grid grid-cols-2 gap-2">
                <Button type="submit" disabled={busy || digits.some((digit) => !digit)}>{t("staffInvitation.accept")}</Button>
                <Button type="button" variant="soft" disabled={busy} onClick={() => void respond("reject")}>{t("staffInvitation.reject")}</Button>
              </div>
            </form>
          ) : null}
        </Card>
      ) : null}
    </section>
  );
}
