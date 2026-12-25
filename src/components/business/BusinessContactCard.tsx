import { IconLocation, IconMapPin, IconNavigation, IconPhone } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import type { BusinessDetail } from "@/types/models";

/** Full contact details are rendered only from an authorized service projection. */
export function BusinessContactCard({ business }: { business: BusinessDetail }) {
  if (business.contactVisibility === "public") return null;
  const address = business.addressText ?? business.address;
  const destination = business.mapPin ?? address;
  return (
    <Card data-business-contact className="enter enter-2 flex flex-col gap-3 p-4">
      <h2 className="text-section text-text">{t("business.contact.title")}</h2>
      {business.phone ? (
        <a href={`tel:${business.phone}`} className="flex min-h-11 items-center gap-2 text-body text-text focus-ring">
          <IconPhone className="icon-md shrink-0 text-primary" aria-hidden="true" />
          <span dir="ltr">{business.phone}</span>
        </a>
      ) : null}
      {address ? (
        <div className="flex items-start gap-2 text-body text-text">
          <IconMapPin className="icon-md shrink-0 text-primary" aria-hidden="true" />
          <span>{address}</span>
        </div>
      ) : null}
      {business.mapPin ? (
        <div className="flex items-start gap-2 text-small text-text-muted">
          <IconLocation className="icon-md shrink-0 text-primary" aria-hidden="true" />
          <span>{business.mapPin}</span>
        </div>
      ) : null}
      {destination ? (
        <Button
          variant="soft"
          size="sm"
          iconStart={<IconNavigation className="icon-md" aria-hidden="true" />}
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
      ) : null}
    </Card>
  );
}
