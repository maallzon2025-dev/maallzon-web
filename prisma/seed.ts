// Fills the database with the categories, products, banners and settings shown in the design,
// plus sample customers and orders so the admin dashboard has something to show.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const $ = (n: number) => Math.round(n * 100);

const categories = [
  { slug: "energy-drinks", name: "Energy drinks", tint: "#FDE5D6", image: "/products/red-bull-24.png",
    description: "Original, zero sugar and fruity flavours — single cans or money-saving packs." },
  { slug: "snacks-chips", name: "Snacks & chips", tint: "#FCE4E8", image: "/products/pringles-original-165.png",
    description: "Crisps, curls and tortilla chips for every movie night." },
  { slug: "sweets-bars", name: "Sweets & bars", tint: "#F6EDE3", image: "/products/dadol-sour-cola-dates.png",
    description: "Sour sweets, date treats and bars." },
  { slug: "nuts-healthy", name: "Nuts & healthy", tint: "#EFE9E1", image: "/products/doritos-sweet-chili.png",
    description: "Lighter snacks and smaller portions." },
  { slug: "drinks-water", name: "Drinks & water", tint: "#E3EEFB", image: "/products/pokka-vitaene-c.png",
    description: "Juices, vitamin drinks and water." },
  { slug: "packs-deals", name: "Packs & deals", tint: "#FFF2D3", image: "/products/c4-cosmic-rainbow-12.png",
    description: "Better price on 6, 12 and 24 packs.", showInMenu: false },
];

type P = {
  slug: string; name: string; cat: string; price: number; old?: number; rating: number;
  badge?: string; size?: string; tint: string; sku: string; brand: string; stock?: number;
  best?: boolean; isNew?: boolean; home?: boolean; sugarFree?: boolean; sold?: number; desc?: string;
  gallery?: string[];
};

const PEACH = "#FDE7DA", GREEN = "#EEF2DD", YELLOW = "#FFF2D6", PINK = "#FBE4EE", BLUE = "#E2EDFA",
  GREY = "#F0EFED", BEIGE = "#F5EDE4", LAVENDER = "#E9ECF6";

const products: P[] = [
  { slug: "red-bull-250", name: "Red Bull Energy Drink 250 ml", cat: "energy-drinks", price: 2.49, rating: 4.8, badge: "Bestseller", size: "250", tint: PEACH, sku: "MZ-EN-0501", brand: "Red Bull", best: true, sold: 412 },
  { slug: "monster-zero-500", name: "Monster Energy Zero Sugar 500 ml", cat: "energy-drinks", price: 2.49, rating: 4.7, badge: "Zero sugar", size: "500", tint: GREEN, sku: "MZ-EN-0502", brand: "Monster Energy", best: true, sugarFree: true, sold: 356 },
  { slug: "c4-cosmic-rainbow-473", name: "C4 Cosmic Rainbow 473 ml", cat: "energy-drinks", price: 2.29, old: 2.79, rating: 4.9, badge: "SALE", size: "500", tint: YELLOW, sku: "MZ-EN-0503", brand: "C4 Energy", best: true, sugarFree: true, sold: 298, stock: 92,
    desc: "Zero-sugar performance energy with a sweet fruity rainbow-candy flavour. Best served ice-cold — on the road, at the gym or during late study nights." },
  { slug: "pringles-original-165", name: "Pringles Original 165 g", cat: "snacks-chips", price: 1.79, rating: 4.6, size: "", tint: PINK, sku: "MZ-SN-0201", brand: "Pringles", best: true, sold: 260 },
  { slug: "pofak-cheese-curls", name: "Pofak Oman Cheese Curls", cat: "snacks-chips", price: 2.19, old: 2.59, rating: 4.5, badge: "SALE", tint: YELLOW, sku: "MZ-SN-0200", brand: "Oman", best: true, sold: 240 },
  { slug: "dadol-sour-cola-dates", name: "DADDL Sour Cola Dates 125 g", cat: "sweets-bars", price: 1.49, rating: 4.7, tint: BEIGE, sku: "MZ-SW-0301", brand: "DADDL", best: true, sold: 190 },
  { slug: "doritos-sweet-chili", name: "Doritos Sweet Chili 21 g", cat: "nuts-healthy", price: 4.99, rating: 4.8, badge: "Healthy", tint: LAVENDER, sku: "MZ-NU-0250", brand: "Doritos", best: true, sold: 180 },
  { slug: "pokka-vitaene-c", name: "Pokka Vitaene C 300 ml", cat: "drinks-water", price: 0.99, rating: 4.6, tint: BLUE, sku: "MZ-DR-0401", brand: "Pokka", best: true, sold: 170 },
  { slug: "bum-peach-honey-330", name: "BUM Energy Peach Honey 330 ml", cat: "energy-drinks", price: 1.99, rating: 4.7, badge: "New", size: "330", tint: PINK, sku: "MZ-EN-0504", brand: "BUM Energy", isNew: true, sold: 120 },
  { slug: "boom-boom-330", name: "Boom Boom Energy 330 ml", cat: "energy-drinks", price: 1.99, rating: 4.6, badge: "New", size: "330", tint: BLUE, sku: "MZ-EN-0505", brand: "Boom Boom", isNew: true, sold: 110 },
  { slug: "red-bull-24", name: "Red Bull 24-pack", cat: "packs-deals", price: 13.49, old: 14.94, rating: 4.9, badge: "SALE", size: "PACK", tint: PEACH, sku: "MZ-PK-0601", brand: "Red Bull", sold: 95 },
  { slug: "monster-zero-24", name: "Monster Zero Sugar 24-pack", cat: "packs-deals", price: 13.49, old: 14.94, rating: 4.8, badge: "SALE", size: "PACK", tint: GREEN, sku: "MZ-PK-0602", brand: "Monster Energy", sugarFree: true, sold: 90 },
  { slug: "c4-cosmic-rainbow-12", name: "C4 Cosmic Rainbow 12-pack", cat: "energy-drinks", price: 23.99, rating: 4.6, size: "PACK", tint: YELLOW, sku: "MZ-EN-0506", brand: "C4 Energy", sugarFree: true, sold: 60 },
  { slug: "bum-peach-honey-500", name: "BUM Energy Peach Honey 500 ml", cat: "energy-drinks", price: 2.49, rating: 4.5, size: "500", tint: PINK, sku: "MZ-EN-0507", brand: "BUM Energy", sold: 55 },
  { slug: "abe-orange-burst-330", name: "ABE Orange Burst 330 ml", cat: "energy-drinks", price: 2.29, rating: 4.7, badge: "New", size: "330", tint: GREY, sku: "MZ-EN-0508", brand: "ABE", isNew: true, sold: 40 },
  { slug: "v-guarana-24", name: "V Guarana Energy 24 × 250 ml", cat: "energy-drinks", price: 36.9, rating: 4.6, badge: "New", size: "PACK", tint: GREEN, sku: "MZ-EN-0509", brand: "V Energy", isNew: true, sold: 30 },
  { slug: "tiffany-bugles-cheese", name: "Tiffany Bugles Cheese 75 g", cat: "snacks-chips", price: 1.29, rating: 4.5, badge: "New", tint: GREY, sku: "MZ-SN-0202", brand: "Tiffany", isNew: true, sold: 35, stock: 4 },
  { slug: "asf-tortilla-salted", name: "ASF Tortilla Chips Salted", cat: "snacks-chips", price: 2.49, old: 2.99, rating: 4.6, badge: "SALE", tint: GREY, sku: "MZ-SN-0203", brand: "ASF", isNew: true, sold: 28, stock: 6 },
  { slug: "dadol-sour-watermelon", name: "DADDL Sour Watermelon 125 g", cat: "sweets-bars", price: 2.29, rating: 4.5, tint: LAVENDER, sku: "MZ-SW-0302", brand: "DADDL", sold: 45, stock: 0 },
  // Monster range (same rows as migration 20261212180000_monster_range)
  { slug: "monster-original-500", name: "Monster Energy Original 500 ml", cat: "energy-drinks", price: 2.49, rating: 4.5, badge: "New", size: "500", tint: GREEN, sku: "MZ-EN-0510", brand: "Monster Energy", isNew: true,
    gallery: ["/products/monster-original-500.png", "/products/monster-trio.webp", "/products/monster-original-24.png"],
    desc: "The original Monster Energy with taurine and ginseng — the classic green claw. Best served ice-cold." },
  { slug: "monster-ultra-white-500", name: "Monster Energy Ultra Zero Sugar 500 ml", cat: "energy-drinks", price: 2.49, rating: 4.5, badge: "Zero sugar", size: "500", tint: GREY, sku: "MZ-EN-0511", brand: "Monster Energy", isNew: true, sugarFree: true,
    gallery: ["/products/monster-ultra-white-500.png", "/products/monster-trio.webp", "/products/monster-ultra-white-24.png"],
    desc: "Monster Ultra — the white can: light, crisp citrus taste with zero sugar. Best served ice-cold." },
  { slug: "monster-ultra-blue-hawaiian", name: "Monster Energy Ultra Blue Hawaiian 473 ml", cat: "energy-drinks", price: 2.49, rating: 4.5, badge: "Zero sugar", size: "500", tint: BLUE, sku: "MZ-EN-0512", brand: "Monster Energy", isNew: true, sugarFree: true,
    gallery: ["/products/monster-ultra-blue-hawaiian.png", "/products/monster-mix-12.png"],
    desc: "Monster Ultra Blue Hawaiian — tropical fruit flavour with zero sugar. Best served ice-cold." },
  { slug: "monster-original-24", name: "Monster Energy Original 24 × 500 ml", cat: "packs-deals", price: 54.99, rating: 4.5, badge: "New", size: "PACK", tint: GREEN, sku: "MZ-PK-0603", brand: "Monster Energy", isNew: true,
    gallery: ["/products/monster-original-24.png", "/products/monster-original-500.png"],
    desc: "A tray of 24 original Monster Energy cans (500 ml each) — better value for the office, gym or shop." },
  { slug: "monster-ultra-white-24", name: "Monster Energy Ultra Zero Sugar 24 × 500 ml", cat: "packs-deals", price: 54.99, rating: 4.5, badge: "Zero sugar", size: "PACK", tint: GREY, sku: "MZ-PK-0604", brand: "Monster Energy", isNew: true, sugarFree: true,
    gallery: ["/products/monster-ultra-white-24.png", "/products/monster-ultra-white-500.png"],
    desc: "A tray of 24 Monster Ultra zero-sugar cans (500 ml each)." },
  { slug: "monster-rio-punch-12", name: "Monster Energy Rio Punch 12 × 500 ml", cat: "packs-deals", price: 27.99, rating: 4.5, badge: "New", size: "PACK", tint: GREEN, sku: "MZ-PK-0605", brand: "Monster Energy", isNew: true,
    desc: "Juiced Monster Rio Punch — energy with a tropical fruit-punch taste. A tray of 12 cans (500 ml each)." },
  { slug: "monster-mix-12", name: "Monster Energy Mix — 12 flavours (473 ml)", cat: "packs-deals", price: 27.99, rating: 4.5, badge: "New", size: "PACK", tint: LAVENDER, sku: "MZ-PK-0606", brand: "Monster Energy", isNew: true,
    desc: "Twelve different Monster flavours in one box — try them all and find your favourite." },
];

// filled in per product from the admin panel; empty until real values are known
const nutrition = "[]";

const customers = [
  ["Dilshod Karimov", "dilshod@example.com"], ["Madina Rahimova", "madina@example.com"],
  ["Farrukh Saidov", "farrukh@example.com"], ["Nigora Aliyeva", "nigora@example.com"],
  ["Bekzod Rustamov", "bekzod@example.com"], ["Sitora Yusupova", "sitora@example.com"],
  ["Aziz Tursunov", "aziz@example.com"], ["Jamshid Nazarov", "jamshid@example.com"],
];

async function main() {
  // Safety: never wipe a database that already holds real orders unless explicitly forced.
  if ((await db.order.count()) > 0 && process.env.SEED_FORCE !== "1") {
    throw new Error("Database already has orders. Re-run with SEED_FORCE=1 if you really want to wipe it.");
  }
  // SEED_DEMO=0 → only the catalogue, settings and the owner (use this for the live site)
  const demo = process.env.SEED_DEMO !== "0";
  // wipe (child tables first)
  await db.orderEvent.deleteMany(); await db.orderItem.deleteMany(); await db.order.deleteMany();
  await db.review.deleteMany(); await db.favorite.deleteMany(); await db.variant.deleteMany();
  await db.product.deleteMany(); await db.category.deleteMany(); await db.address.deleteMany();
  await db.user.deleteMany(); await db.promoCode.deleteMany(); await db.banner.deleteMany();
  await db.deliveryZone.deleteMany(); await db.storeSettings.deleteMany();
  await db.contactMessage.deleteMany(); await db.subscriber.deleteMany();

  await db.storeSettings.create({ data: { id: 1 } });

  const cats: Record<string, string> = {};
  for (const [i, c] of categories.entries()) {
    const row = await db.category.create({ data: { ...c, sortOrder: i } });
    cats[c.slug] = row.id;
  }

  const prodIds: Record<string, string> = {};
  for (const p of products) {
    const row = await db.product.create({
      data: {
        slug: p.slug, name: p.name, categoryId: cats[p.cat], brand: p.brand,
        priceCents: $(p.price), oldPriceCents: p.old ? $(p.old) : null, costCents: Math.round($(p.price) * 0.6),
        sku: p.sku, stock: p.stock ?? 60, rating: p.rating, badge: p.badge ?? null, size: p.size ?? "",
        sugarFree: !!p.sugarFree, tint: p.tint, image: `/products/${p.slug}.png`,
        bestSeller: !!p.best, isNew: !!p.isNew, showOnHome: !!(p.best || p.isNew), sold: p.sold ?? 0,
        description: p.desc ?? `${p.name} from ${p.brand}. Best enjoyed chilled with friends.`,
        tags: [p.brand.toLowerCase(), p.size ? `${p.size} ml` : ""].filter(Boolean).join(","),
        details: JSON.stringify([
          p.size && p.size !== "PACK" ? `Volume: ${p.name.match(/\d+ ?ml/)?.[0] ?? p.size + " ml"} can` : `Pack: ${p.name}`,
          `Brand: ${p.brand}`, "Store cool and dry. Best served chilled.",
        ]),
        nutrition,
        gallery: p.slug === "c4-cosmic-rainbow-473"
          ? JSON.stringify(["/products/c4-cosmic-rainbow-473-large.png", "/products/c4-cosmic-rainbow-12.png"])
          : p.slug === "monster-zero-500"
            ? JSON.stringify(["/products/monster-zero-500.png", "/products/monster-trio.webp"])
            : JSON.stringify(p.gallery ?? []),
      },
    });
    prodIds[p.slug] = row.id;
  }

  // C4 has pack sizes, as in the admin "Variants" table
  const c4 = prodIds["c4-cosmic-rainbow-473"];
  await db.variant.createMany({
    data: [
      { productId: c4, group: "Size", name: "330 ml", priceCents: $(2.29), stock: 92, sku: "MZ-EN-0503-330", sortOrder: 0 },
      { productId: c4, group: "Size", name: "500 ml", priceCents: $(2.29), stock: 92, sku: "MZ-EN-0503-500", sortOrder: 1 },
      { productId: c4, group: "Pack", name: "Single can", priceCents: $(2.29), stock: 92, sku: "MZ-EN-0503", sortOrder: 0 },
      { productId: c4, group: "Pack", name: "6-pack", priceCents: $(12.49), stock: 24, sku: "MZ-EN-0503-6", sortOrder: 1 },
      { productId: c4, group: "Pack", name: "12-pack", priceCents: $(23.99), stock: 10, sku: "MZ-EN-0503-12", sortOrder: 2 },
    ],
  });

  await db.banner.createMany({
    data: [
      { slot: "HERO", eyebrow: "Energy · Snacks · Everyday treats", title: "Fuel up.\nSnack up.", subtitle: "Energy drinks, chips, sweets and everyday snacks — delivered fast to your door.", linkLabel: "Shop now", href: "/shop", image: "/img/hero-cans.png", theme: "orange", sortOrder: 0 },
      { slot: "SIDE", eyebrow: "Zero sugar range", title: "Full charge.\nZero sugar.", linkLabel: "Shop Zero", href: "/shop/energy-drinks?sugar=zero", image: "/img/banner-zero.png", theme: "dark", sortOrder: 1 },
      { slot: "SIDE", eyebrow: "Snack box", title: "Movie night,\nsorted.", linkLabel: "Build a box", href: "/shop/snacks-chips", image: "/img/banner-snack.png", theme: "peach", sortOrder: 2 },
    ],
  });

  const d = (s: string) => new Date(s);
  await db.promoCode.createMany({
    data: [
      { code: "MZ10", type: "PERCENT", value: 10, description: "10% off everything", used: 214, endsAt: d("2026-12-31T23:59:59Z") },
      { code: "SIXPACK", type: "FIXED", value: 200, description: "AED 2.00 off any 6-pack", used: 58, usageLimit: 500, endsAt: d("2027-01-15T23:59:59Z") },
      { code: "WELCOME5", type: "PERCENT", value: 5, description: "5% off first order", used: 96, firstOrderOnly: true },
      { code: "FREESHIP", type: "FREESHIP", value: 0, description: "Free delivery", used: 0, usageLimit: 200, startsAt: d("2026-12-20T00:00:00Z") },
      { code: "SUMMER20", type: "PERCENT", value: 20, description: "20% off energy drinks", used: 300, usageLimit: 300, endsAt: d("2026-08-31T23:59:59Z"), categoryId: cats["energy-drinks"] },
    ],
  });

  await db.deliveryZone.createMany({
    data: [
      { name: "City centre", feeCents: 150, freeOverCents: 2500, time: "30–60 min", sortOrder: 0 },
      { name: "Outer districts", feeCents: 300, freeOverCents: 4000, time: "1–2 hours", sortOrder: 1 },
      { name: "Pick up from store", feeCents: 0, time: "Same day", isPickup: true, sortOrder: 2 },
    ],
  });

  // staff
  const ownerEmail = process.env.ADMIN_EMAIL ?? "owner@maallzon.test";
  const ownerPass = process.env.ADMIN_PASSWORD;
  if (!ownerPass) throw new Error("Set ADMIN_PASSWORD in .env before seeding");
  await db.user.create({ data: { name: "Store owner", email: ownerEmail.toLowerCase(), role: "OWNER", passwordHash: await bcrypt.hash(ownerPass, 10) } });

  if (!demo) {
    console.log(`Seeded catalogue only (${(await db.product.count())} products, no demo orders).`);
    return;
  }
  const courier = await db.user.create({ data: { name: "Courier", email: "courier@maallzon.test", role: "COURIER", passwordHash: await bcrypt.hash(ownerPass, 10) } });

  // sample customers & orders (dashboard demo data)
  const custHash = await bcrypt.hash("customer-demo-" + ownerPass, 10);
  const custIds: string[] = [];
  for (const [name, email] of customers) {
    const u = await db.user.create({ data: { name, email, role: "CUSTOMER", passwordHash: custHash, phone: "[phone]" } });
    await db.address.create({ data: { userId: u.id, city: "Dubai", street: "Demo street 1", isDefault: true } });
    custIds.push(u.id);
  }

  const all = await db.product.findMany();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const statuses = ["DELIVERED", "DELIVERED", "DELIVERED", "DELIVERED", "ON_THE_WAY", "PACKING", "CONFIRMED", "PLACED", "CANCELLED"];
  const now = Date.now();
  let number = 10400;
  for (let day = 21; day >= 0; day--) {
    const count = 2 + Math.floor(rnd() * 5);
    for (let k = 0; k < count; k++) {
      const created = new Date(now - day * 86400000 - Math.floor(rnd() * 10) * 3600000);
      const ci = Math.floor(rnd() * custIds.length);
      const n = 1 + Math.floor(rnd() * 4);
      const items = Array.from({ length: n }, () => {
        const p = all[Math.floor(rnd() * all.length)];
        return { productId: p.id, name: p.name, sku: p.sku, image: p.image, priceCents: p.priceCents, qty: 1 + Math.floor(rnd() * 2) };
      });
      const subtotal = items.reduce((s, i) => s + i.priceCents * i.qty, 0);
      const delivery = subtotal >= 2500 ? 0 : 150;
      const status = day > 2 ? statuses[Math.floor(rnd() * 4)] : statuses[Math.floor(rnd() * statuses.length)];
      number++;
      await db.order.create({
        data: {
          number, userId: custIds[ci], name: customers[ci][0], email: customers[ci][1], phone: "[phone]",
          city: "Dubai", street: "Demo street 1", deliveryZone: "City centre",
          deliveryCents: delivery, paymentMethod: rnd() > 0.4 ? "COD" : "CARD_ON_DELIVERY",
          paymentStatus: status === "DELIVERED" ? "PAID" : "UNPAID", status,
          subtotalCents: subtotal, totalCents: subtotal + delivery, createdAt: created,
          courierId: status === "ON_THE_WAY" ? courier.id : null,
          items: { create: items },
          events: { create: [{ title: "Order placed", detail: "on the website", color: "blue", createdAt: created }] },
        },
      });
    }
  }

  // a couple of reviews
  await db.review.createMany({
    data: [
      { productId: c4, name: "Dilshod K.", rating: 5, text: "Arrived cold and fast. Great flavour." },
      { productId: c4, name: "Madina R.", rating: 5, text: "My favourite zero sugar drink." },
    ],
  });

  console.log(`Seeded ${all.length} products, ${number - 10400} orders.`);
}

main().finally(() => db.$disconnect());
