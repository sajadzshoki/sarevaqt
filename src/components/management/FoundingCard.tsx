import { IconArrowLeft, IconSparkles, IconX } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/base/Button";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { businessManagementService } from "@/services";
import type { FoundingInfo } from "@/types/models";

/**
 * Founding congratulation on the owner dashboard (D144): a festive promo
 * card with the glossy "100" badge artwork, shown in full the first time,
 * then collapsing to a small dismissible rank badge. Renders nothing for
 * non-founders. Seen-state is per business in localStorage.
 */

type FoundingCardState = "new" | "seen" | "dismissed";

const stateKey = (businessId: string) => `foundingCard:${businessId}`;
const BADGE_IMAGE = mediaUrl("/media/founding-100.webp");

function readState(businessId: string): FoundingCardState {
  try {
    const value = localStorage.getItem(stateKey(businessId));
    return value === "seen" || value === "dismissed" ? value : "new";
  } catch {
    return "new";
  }
}

function writeState(businessId: string, state: FoundingCardState): void {
  try {
    localStorage.setItem(stateKey(businessId), state);
  } catch {
    // Storage unavailable: the card simply reappears next visit.
  }
}

export function FoundingCard({ businessId }: { businessId: string }) {
  const [info, setInfo] = useState<FoundingInfo | null>(null);
  const [state, setState] = useState<FoundingCardState>(() => readState(businessId));

  useEffect(() => {
    let active = true;
    Promise.resolve(businessManagementService.getFoundingInfo(businessId))
      .then((value) => {
        if (active) setInfo(value);
      })
      .catch(() => {
        if (active) setInfo(null);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  if (!info || state === "dismissed") return null;

  const dismissFull = () => {
    writeState(businessId, "seen");
    setState("seen");
  };
  const dismissBadge = () => {
    writeState(businessId, "dismissed");
    setState("dismissed");
  };
  const scrollToReferral = () => {
    document
      .getElementById("business-referral-card")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  if (state === "seen") {
    return (
      <div className="flex items-center gap-2 rounded-full bg-gradient-promo py-1 pe-1 ps-2 text-on-primary shadow-card">
        <img src={BADGE_IMAGE} alt="" className="h-8 w-auto shrink-0" />
        <span className="flex-1 text-xs font-bold">
          {t("manage.founding.badge", { rank: info.rank })}
        </span>
        <button
          type="button"
          onClick={dismissBadge}
          aria-label={t("ui.close")}
          className="grid size-7 shrink-0 place-items-center rounded-full text-on-primary/70 transition-motion hover:bg-on-primary/15 hover:text-on-primary"
        >
          <IconX className="icon-sm" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section className="relative isolate overflow-hidden rounded-lg bg-gradient-promo text-on-primary shadow-card">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -z-10 -start-10 -top-16 size-36 rounded-full bg-on-primary/10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -end-8 -z-10 size-32 rounded-full bg-gradient-orb"
      />
      <IconSparkles
        aria-hidden="true"
        className="icon-md pointer-events-none absolute end-1/2 top-3 text-accent-bright"
      />
      <div className="relative flex items-center gap-3 p-4">
        <img
          src={BADGE_IMAGE}
          alt=""
          className="h-28 w-auto shrink-0 drop-shadow-lg sm:h-36"
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <h2 className="font-pinar text-title font-bold">
            <span className="text-accent-bright">{formatNumber(info.limit)}</span>{" "}
            {t("manage.founding.titleSuffix")}
          </h2>
          <p className="text-small leading-6 text-on-primary/85">
            {t("manage.founding.cardBody", { limit: info.limit })}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Button
              variant="promo"
              size="sm"
              onClick={scrollToReferral}
              iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
            >
              {t("manage.founding.viewCode")}
            </Button>
            <Button variant="soft" size="sm" onClick={dismissFull}>
              {t("manage.founding.dismiss")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
