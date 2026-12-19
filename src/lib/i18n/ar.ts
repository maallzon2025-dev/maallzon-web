import { AR_ACCOUNT } from "./ar-account";
import { AR_CATALOG } from "./ar-catalog";
import { AR_COMMON } from "./ar-common";
import { AR_FIX_ADMINCAT } from "./ar-fix-admincat";
import { AR_FIX_ADMINOPS } from "./ar-fix-adminops";
import { AR_FIX_AUTH } from "./ar-fix-auth";
import { AR_FIX_CART } from "./ar-fix-cart";
import { AR_FIX_CONTENT } from "./ar-fix-content";
import { AR_FIX_HOME } from "./ar-fix-home";
import { AR_FIX_PRODUCT } from "./ar-fix-product";
import { AR_FIX_SHOP } from "./ar-fix-shop";

/** All Arabic store-front strings, keyed by the English text. */
export const AR: Record<string, string> = {
  ...AR_COMMON,
  ...AR_CATALOG,
  ...AR_ACCOUNT,
  ...AR_FIX_AUTH,
  ...AR_FIX_PRODUCT,
  ...AR_FIX_CART,
  ...AR_FIX_SHOP,
  ...AR_FIX_HOME,
  ...AR_FIX_CONTENT,
  ...AR_FIX_ADMINOPS,
  ...AR_FIX_ADMINCAT,
};
