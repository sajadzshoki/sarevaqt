import { useNavigate } from "react-router";
import { LocationForm } from "@/components/profile/LocationForm";
import { PageHeader } from "@/components/profile/PageHeader";
import { t } from "@/i18n";

export function LocationScreen() {
  const navigate = useNavigate();
  return (
    <main className="flex flex-col gap-5 p-4 pb-nav pt-safe">
      <PageHeader
        title={t("profile.location.title")}
        description={t("profile.location.description")}
        onBack={() => navigate("/profile")}
      />
      <LocationForm />
    </main>
  );
}
