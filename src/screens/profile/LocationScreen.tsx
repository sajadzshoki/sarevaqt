import { useBackOrHome } from "@/lib/useBackOrHome";
import { LocationForm } from "@/components/profile/LocationForm";
import { PageHeader } from "@/components/profile/PageHeader";
import { t } from "@/i18n";

export function LocationScreen() {
  const goBack = useBackOrHome();
  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("profile.location.title")} onBack={goBack} />
      <LocationForm />
    </main>
  );
}
