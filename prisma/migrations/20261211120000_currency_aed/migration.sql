-- Store currency is the UAE dirham.
ALTER TABLE "StoreSettings" ALTER COLUMN "currency" SET DEFAULT 'AED';
ALTER TABLE "StoreSettings" ALTER COLUMN "currencySymbol" SET DEFAULT 'AED ';

-- Update the existing settings row and the one promo description that mentions dollars.
UPDATE "StoreSettings" SET "currency" = 'AED', "currencySymbol" = 'AED ' WHERE "id" = 1;
UPDATE "PromoCode" SET "description" = 'AED 2.00 off any 6-pack' WHERE "code" = 'SIXPACK' AND "description" LIKE '$%';
