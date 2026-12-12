import { AR_ACCOUNT } from "./ar-account";
import { AR_CATALOG } from "./ar-catalog";
import { AR_COMMON } from "./ar-common";

/** All Arabic store-front strings, keyed by the English text. */
export const AR: Record<string, string> = { ...AR_COMMON, ...AR_CATALOG, ...AR_ACCOUNT };
