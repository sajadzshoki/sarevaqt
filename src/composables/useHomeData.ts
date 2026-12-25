import { homeService } from "@/services";
import { homeCacheRevision } from "@/lib/homeCache";
import type { HomeData } from "@/types/models";
import { useSession } from "./session";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<HomeData>>();

/** Home payload for the selected city and user origin; invalidated by mode writes. */
export function useHomeData(): HomeData {
  const { session } = useSession();
  const origin = session.lat != null && session.lng != null
    ? { lat: session.lat, lng: session.lng }
    : null;
  const key = `${session.cityId}:${origin?.lat ?? ""}:${origin?.lng ?? ""}:${homeCacheRevision()}`;
  let resource = cache.get(key);
  if (!resource) {
    resource = createResource(() => homeService.getHome(session.cityId, origin));
    cache.set(key, resource);
  }
  return useResource(resource);
}
