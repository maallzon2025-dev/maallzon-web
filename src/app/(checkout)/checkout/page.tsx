import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cartDetails, readPromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { Steps } from "@/components/store/Steps";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { isBlank } from "@/lib/format";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [cart, settings, user, promo, zones] = await Promise.all([
    cartDetails(), getSettings(), currentUser(), readPromo(),
    db.deliveryZone.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  if (!cart.items.length) redirect("/cart");
  const base = await computeTotals({
    lines: cart.items.map((i) => ({ unit: i.unit, qty: i.qty, product: { categoryId: i.product.categoryId } })),
    subtotal: cart.subtotal, promoCode: promo, userId: user?.id ?? null, zone: null, freeDeliveryOver: settings.freeDeliveryOver,
  });
  const address = user ? await db.address.findFirst({ where: { userId: user.id }, orderBy: { isDefault: "desc" } }) : null;
  const freeShipPromo = !!base.promoLabel?.includes("free delivery");

  return (
    <div className="container-mz pb-36 md:pb-16">
      <Steps current={2} />
      <CheckoutForm
        symbol={settings.currencySymbol}
        isOpen={settings.isOpen}
        items={cart.items.map((i) => ({ key: i.key, name: i.product.name + (i.variant && i.variant.name !== "Single can" ? ` · ${i.variant.name}` : ""), image: i.product.image, tint: i.product.tint, qty: i.qty, total: i.total }))}
        subtotal={base.subtotal}
        discount={base.discount}
        promoLabel={base.promoLabel}
        freeShipPromo={freeShipPromo}
        zones={zones.map((z) => ({ id: z.id, name: z.name, time: z.time, fee: z.feeCents, freeOver: z.freeOverCents, pickup: z.isPickup }))}
        payments={{ cod: settings.codEnabled, card: settings.cardOnDelivery, online: settings.onlinePayments }}
        defaults={{
          name: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "",
          city: address?.city ?? settings.city ?? "", street: address?.street ?? "", apartment: address?.apartment ?? "",
        }}
        storeAddress={isBlank(settings.address) ? "Collect your order at our store" : settings.address}
      />
    </div>
  );
}
