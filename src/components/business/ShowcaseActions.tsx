import { IconNavigation, IconPhone } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { t } from "@/i18n";

interface ShowcaseActionsProps {
  phone?: string;
  destination?: string;
}

/** Showcase has contact and directions only—never booking, slots, or payment actions. */
export function ShowcaseActions({ phone, destination }: ShowcaseActionsProps) {
  if (!phone && !destination) return null;
  return (
    <div className="pointer-events-auto flex gap-2">
      {phone && (
        <Button
          variant="soft"
          size="lg"
          className="flex-1"
          iconStart={<IconPhone className="icon-lg" aria-hidden="true" />}
          onClick={() => { window.location.href = `tel:${phone}`; }}
        >
          {t("businessMode.call")}
        </Button>
      )}
      {destination && (
        <Button
          variant="cta"
          size="lg"
          className="flex-1"
          iconStart={<IconNavigation className="icon-lg" aria-hidden="true" />}
          onClick={() => {
            window.open(
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`,
              "_blank",
              "noopener,noreferrer",
            );
          }}
        >
          {t("businessMode.directions")}
        </Button>
      )}
    </div>
  );
}
