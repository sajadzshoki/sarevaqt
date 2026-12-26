import { useEffect, useState } from "react";
import { locationService } from "@/services";
import type { City, Neighborhood, Province } from "@/types/models";

/** Load cities once and neighborhoods whenever the selected city changes. */
export function useLocations(cityId: string) {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return Promise.all([locationService.listCities(), locationService.listProvinces()]);
      })
      .then(([items, provinceItems]) => {
        if (active) {
          setCities(items);
          setProvinces(provinceItems);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setNeighborhoods([]);
        return locationService.listNeighborhoods(cityId);
      })
      .then((items) => {
        if (active) setNeighborhoods(items);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [cityId, revision]);

  return {
    provinces,
    cities,
    neighborhoods,
    loading,
    error,
    reload: () => setRevision((value) => value + 1),
  };
}
