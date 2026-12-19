-- Arabic texts for categories, products and banners; seller identity in settings
ALTER TABLE "Category" ADD COLUMN "descriptionAr" TEXT;
ALTER TABLE "Product" ADD COLUMN "descriptionAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN "detailsAr" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Banner" ADD COLUMN "eyebrowAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Banner" ADD COLUMN "titleAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Banner" ADD COLUMN "subtitleAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Banner" ADD COLUMN "linkLabelAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StoreSettings" ADD COLUMN "legalName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StoreSettings" ADD COLUMN "tradeLicence" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StoreSettings" ADD COLUMN "vatTrn" TEXT NOT NULL DEFAULT '';
