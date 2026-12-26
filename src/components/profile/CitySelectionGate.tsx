import { useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import { Button } from "@/components/base/Button";
import { Dialog } from "@/components/base/Dialog";
import { ErrorState } from "@/components/base/ErrorState";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { useSession } from "@/composables/session";
import { useLocations } from "@/composables/useLocations";
import { t } from "@/i18n";

/** One required city choice for a guest or a first login; later edits live in Profile. */
export function CitySelectionGate() {
  const location = useLocation();
  const { session, update } = useSession();
  const { cities, loading, error, reload } = useLocations(session.cityId);
  const [cityId, setCityId] = useState(session.cityId);
  const [name, setName] = useState(session.name ?? "");

  if (session.citySelected || location.pathname.startsWith("/admin")) return null;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!cityId) return;
    update({ name: name.trim(), cityId, neighborhoodId: null, citySelected: true });
  };

  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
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
          <Input
            label={t("profile.location.fullNameLabel")}
            placeholder={t("profile.location.fullNamePlaceholder")}
            helperText={t("profile.location.fullNameHint")}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Select
            label={t("profile.location.cityLabel")}
            options={cities.map((city) => ({ value: city.id, label: city.name }))}
            value={cityId}
            onChange={setCityId}
            error={!cityId ? t("profile.location.cityRequired") : undefined}
          />
          <Button type="submit" block disabled={!cityId}>
            {t("common.save")}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
