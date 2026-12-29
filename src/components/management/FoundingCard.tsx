import { IconArrowLeft, IconCrown, IconX } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { FoundingInfo } from "@/types/models";

/**
 * Founding congratulation on the owner dashboard (D144): shown in full the
 * first time, then collapses to a small dismissible rank badge. Renders
 * nothing for non-founders. Seen-state is per business in localStorage.
 */

type FoundingCardState = "new" | "seen" | "dismissed";

const stateKey = (businessId: string) => `foundingCard:${businessId}`;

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
      <div className="flex items-center gap-2 rounded-full border border-border bg-gradient-card py-1 pe-1 ps-4 shadow-card">
        <IconCrown className="icon-md text-primary" aria-hidden="true" />
        <span className="flex-1 text-xs font-bold text-text">
          {t("manage.founding.badge", { rank: info.rank })}
        </span>
        <button
          type="button"
          onClick={dismissBadge}
          aria-label={t("ui.close")}
          className="grid size-7 shrink-0 place-items-center rounded-full text-text-muted transition-motion hover:bg-surface-2 hover:text-text"
        >
          <IconX className="icon-sm" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2">
          <IconCrown className="icon-lg text-primary" aria-hidden="true" />
        </span>
        <h2 className="min-w-0 flex-1 text-section text-text">
          {t("manage.founding.cardTitle")}
        </h2>
      </div>
      <p className="text-sm leading-7 text-text-soft">
        {t("manage.founding.cardBody", { limit: info.limit })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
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
    </Card>
  );
}
