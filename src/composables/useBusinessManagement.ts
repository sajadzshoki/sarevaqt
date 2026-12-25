import { useEffect, useState } from "react";
import { businessManagementService } from "@/services";
import type { BusinessDetail } from "@/types/models";

/** Loads the authorized business-management payload and exposes local replacement after writes. */
export function useBusinessManagement(businessId: string) {
  const [business, setBusiness] = useState<BusinessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return businessManagementService.getBusiness(businessId);
      })
      .then((detail) => {
        if (active) setBusiness(detail);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [businessId, revision]);

  return {
    business,
    loading,
    error,
    setBusiness,
    reload: () => setRevision((value) => value + 1),
  };
}
