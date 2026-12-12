-- Exchange rate for showing store prices in US dollars (AED per 1 USD; the dirham is pegged at 3.6725).
ALTER TABLE "StoreSettings" ADD COLUMN "usdRate" DOUBLE PRECISION NOT NULL DEFAULT 3.6725;
