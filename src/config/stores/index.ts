import { webStoreConfig } from "./web";
import { myketStoreConfig } from "./myket";
import { bazaarStoreConfig } from "./bazaar";

export const storeConfigs = {
  web: webStoreConfig,
  myket: myketStoreConfig,
  bazaar: bazaarStoreConfig,
} as const;

export type StoreBuild = keyof typeof storeConfigs;
