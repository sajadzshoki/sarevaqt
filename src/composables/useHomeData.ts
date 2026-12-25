import { homeService } from "@/services";
import { sortByDistance } from "@/lib/distance";
import { homeCacheRevision } from "@/lib/homeCache";
import type { HomeData } from "@/types/models";
import { useSession } from "./session";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<HomeData>>();

/** Home payload for the selected city; cached per city and invalidated by mode writes. */
export function useHomeData(): HomeData {
  const { session } = useSession();
  const key = `${session.cityId}:${homeCacheRevision()}`;
  let resource = cache.get(key);
  if (!resource) {
    resource = createResource(() => homeService.getHome(session.cityId));
    cache.set(key, resource);
  }
  const data = useResource(resource);
  if (session.lat == null || session.lng == null) return data;
  return {
    ...data,
    nearbyBusinesses: sortByDistance(data.nearbyBusinesses, { lat: session.lat, lng: session.lng }),
  };
}
