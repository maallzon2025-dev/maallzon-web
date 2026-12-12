-- Monster Energy range: seven new products with their photos in /public/products.
-- Products that already exist (same slug or SKU) are left alone, and nothing is added
-- if the category has been removed. Prices are a starting point; change them in Admin → Products.
INSERT INTO "Product" (
  "id", "slug", "name", "brand", "categoryId", "priceCents", "costCents", "sku", "stock",
  "showOnHome", "isNew", "badge", "tags", "size", "sugarFree", "tint", "image", "gallery",
  "details", "description", "updatedAt"
)
SELECT v.id, v.slug, v.name, 'Monster Energy', c.id, v.price, round(v.price * 0.6)::int, v.sku, 60,
  true, true, v.badge, v.tags, v.size, v.sugar_free, v.tint, '/products/' || v.slug || '.png', v.gallery,
  v.details, v.description, CURRENT_TIMESTAMP
FROM (VALUES
  ('mz_monster_original_500', 'monster-original-500', 'Monster Energy Original 500 ml', 'energy-drinks', 249, 'MZ-EN-0510', 'New',
   'monster energy,500 ml', '500', false, '#EEF2DD',
   '["/products/monster-original-500.png","/products/monster-trio.webp","/products/monster-original-24.png"]',
   '["Volume: 500 ml can","Brand: Monster Energy","Store cool and dry. Best served chilled."]',
   'The original Monster Energy with taurine and ginseng — the classic green claw. Best served ice-cold.'),
  ('mz_monster_ultra_white_500', 'monster-ultra-white-500', 'Monster Energy Ultra Zero Sugar 500 ml', 'energy-drinks', 249, 'MZ-EN-0511', 'Zero sugar',
   'monster energy,500 ml,zero sugar', '500', true, '#F0EFED',
   '["/products/monster-ultra-white-500.png","/products/monster-trio.webp","/products/monster-ultra-white-24.png"]',
   '["Volume: 500 ml can","Brand: Monster Energy","Zero sugar","Store cool and dry. Best served chilled."]',
   'Monster Ultra — the white can: light, crisp citrus taste with zero sugar. Best served ice-cold.'),
  ('mz_monster_ultra_blue_hawaiian', 'monster-ultra-blue-hawaiian', 'Monster Energy Ultra Blue Hawaiian 473 ml', 'energy-drinks', 249, 'MZ-EN-0512', 'Zero sugar',
   'monster energy,473 ml,zero sugar', '500', true, '#E2EDFA',
   '["/products/monster-ultra-blue-hawaiian.png","/products/monster-mix-12.png"]',
   '["Volume: 473 ml can","Brand: Monster Energy","Zero sugar","Store cool and dry. Best served chilled."]',
   'Monster Ultra Blue Hawaiian — tropical fruit flavour with zero sugar. Best served ice-cold.'),
  ('mz_monster_original_24', 'monster-original-24', 'Monster Energy Original 24 × 500 ml', 'packs-deals', 5499, 'MZ-PK-0603', 'New',
   'monster energy,500 ml,pack', 'PACK', false, '#EEF2DD',
   '["/products/monster-original-24.png","/products/monster-original-500.png"]',
   '["Pack: 24 × 500 ml cans","Brand: Monster Energy","Store cool and dry. Best served chilled."]',
   'A tray of 24 original Monster Energy cans (500 ml each) — better value for the office, gym or shop.'),
  ('mz_monster_ultra_white_24', 'monster-ultra-white-24', 'Monster Energy Ultra Zero Sugar 24 × 500 ml', 'packs-deals', 5499, 'MZ-PK-0604', 'Zero sugar',
   'monster energy,500 ml,zero sugar,pack', 'PACK', true, '#F0EFED',
   '["/products/monster-ultra-white-24.png","/products/monster-ultra-white-500.png"]',
   '["Pack: 24 × 500 ml cans","Brand: Monster Energy","Zero sugar","Store cool and dry. Best served chilled."]',
   'A tray of 24 Monster Ultra zero-sugar cans (500 ml each).'),
  ('mz_monster_rio_punch_12', 'monster-rio-punch-12', 'Monster Energy Rio Punch 12 × 500 ml', 'packs-deals', 2799, 'MZ-PK-0605', 'New',
   'monster energy,500 ml,juice,pack', 'PACK', false, '#EEF2DD',
   '[]',
   '["Pack: 12 × 500 ml cans","Brand: Monster Energy","Store cool and dry. Best served chilled."]',
   'Juiced Monster Rio Punch — energy with a tropical fruit-punch taste. A tray of 12 cans (500 ml each).'),
  ('mz_monster_mix_12', 'monster-mix-12', 'Monster Energy Mix — 12 flavours (473 ml)', 'packs-deals', 2799, 'MZ-PK-0606', 'New',
   'monster energy,473 ml,mix,pack', 'PACK', false, '#E9ECF6',
   '[]',
   '["Pack: 12 cans × 473 ml, 12 different flavours","Brand: Monster Energy","Store cool and dry. Best served chilled."]',
   'Twelve different Monster flavours in one box — try them all and find your favourite.')
) AS v(id, slug, name, cat, price, sku, badge, tags, size, sugar_free, tint, gallery, details, description)
JOIN "Category" c ON c.slug = v.cat
ON CONFLICT DO NOTHING;

-- Monster Zero Sugar gets the three-can photo as a second picture (only if no gallery was set yet).
UPDATE "Product"
SET "gallery" = '["/products/monster-zero-500.png","/products/monster-trio.webp"]', "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'monster-zero-500' AND "gallery" = '[]';
