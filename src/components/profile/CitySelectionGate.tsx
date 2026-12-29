import { useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import { Button } from "@/components/base/Button";
import { Dialog } from "@/components/base/Dialog";
import { ErrorState } from "@/components/base/ErrorState";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { useSession } from "@/composables/session";
import { useLocations } from "@/composables/useLocations";
import { t } from "@/i18n";

/** Post-login only: guests get the default Tehran city without any profile prompt. */
export function CitySelectionGate() {
  const location = useLocation();
  const { session, update } = useSession();
  const { cities, loading, error, reload } = useLocations(session.cityId || "tehran");
  const [cityId, setCityId] = useState(session.cityId || "tehran");
  const [dismissed, setDismissed] = useState(false);

  const [prevSessionCityId, setPrevSessionCityId] = useState(session.cityId);
  if (session.cityId !== prevSessionCityId) {
    setPrevSessionCityId(session.cityId);
    if (session.cityId) setCityId(session.cityId);
  }

  if (!session.phone || session.citySelected || dismissed
    || location.pathname.startsWith("/admin") || location.pathname.startsWith("/auth")) return null;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!cityId) return;
    update({ cityId, neighborhoodId: null, citySelected: true });
  };

  return (
    <Dialog
      open
      dismissible
      onOpenChange={(open) => { if (!open) setDismissed(true); }}
      title={t("profile.location.title")}
      description={t("profile.location.firstUse")}
    >
      {loading ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="grid gap-3">
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      ) : error ? (
        <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={reload} />
      ) : (
        <form className="flex flex-col gap-4" onSubmit={save}>
          <Select
            label={t("profile.location.cityLabel")}
            options={cities.map((city) => ({ value: city.id, label: city.name }))}
            value={cityId}
            onChange={setCityId}
            error={!cityId ? t("profile.location.cityRequired") : undefined}
          />
          <Button type="submit" block disabled={!cityId}>{t("common.save")}</Button>
          <Button type="button" variant="soft" block onClick={() => setDismissed(true)}>{t("common.cancel")}</Button>
        </form>
      )}
    </Dialog>
  );
}
