/** Default discovery page size; matches the API default. */
export const DISCOVERY_PAGE_SIZE = 15;
export const DISCOVERY_MAX_PAGE_SIZE = 50;
/** Home category rows need one bounded page, not the full city catalog. */
export const HOME_DISCOVERY_LIMIT = DISCOVERY_MAX_PAGE_SIZE;
/** Nearest-business map shows at most six points. */
export const MAP_DISCOVERY_LIMIT = 6;
/** Appointment category mapping uses one bounded city page. */
export const APPOINTMENTS_DISCOVERY_LIMIT = DISCOVERY_MAX_PAGE_SIZE;
/** Nearby home list is capped to the default page size. */
export const HOME_NEARBY_LIMIT = DISCOVERY_PAGE_SIZE;
