import { IconInfoCircle, IconMapPin, IconPhone } from "@tabler/icons-react";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { t } from "@/i18n";
import type { BusinessDetail } from "@/types/models";

/** Contact and location details for the business page info tab. */
export function BusinessInfo({ business }: { business: BusinessDetail }) {
  const fullContact = business.contactVisibility !== "public";
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="flex items-center gap-2 text-section text-text">
        <IconInfoCircle className="icon-md text-primary" aria-hidden="true" />
        {t("business.tabs.info")}
      </h2>
      <div className="flex items-start gap-2 text-body text-text">
        <IconMapPin className="icon-md shrink-0 text-primary" aria-hidden="true" />
        <span>{fullContact ? business.addressText ?? business.address : business.address}</span>
      </div>
      {fullContact && business.phone && (
        <div className="flex items-center gap-2 text-body text-text">
          <IconPhone className="icon-md shrink-0 text-primary" aria-hidden="true" />
          <span dir="ltr">{business.phone}</span>
        </div>
      )}
      <StatusBadge tone={business.isOpen ? "success" : "info"}>
        {t(business.isOpen ? "business.open" : "business.closed")}
      </StatusBadge>
    </Card>
  );
}
