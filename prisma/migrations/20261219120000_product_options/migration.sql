-- Options for any kind of product (size, colour, flavour…), not only packs of cans
ALTER TABLE "Product" ADD COLUMN "optionName" TEXT NOT NULL DEFAULT 'Pack';
ALTER TABLE "Product" ADD COLUMN "optionBase" TEXT NOT NULL DEFAULT '';
