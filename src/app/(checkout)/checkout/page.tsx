import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cartDetails, readPromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { getT } from "@/lib/i18n/server";
import { Steps } from "@/components/store/Steps";
import { CheckoutForm } from "@/components/store/CheckoutForm";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Checkout") };
}

export default async function CheckoutPage() {
  const [cart, settings, user, promo, zone] = await Promise.all([
    cartDetails(), getSettings(), currentUser(), readPromo(),
    // one delivery rate for every order: the first enabled door-delivery zone
    db.deliveryZone.findFirst({ where: { enabled: true }, orderBy: [{ isPickup: "asc" }, { sortOrder: "asc" }] }),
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
        isOpen={settings.isOpen}
        items={cart.items.map((i) => ({ key: i.key, name: i.product.name + (i.variant && i.variant.name !== "Single can" ? ` · ${i.variant.name}` : ""), image: i.product.image, tint: i.product.tint, qty: i.qty, total: i.total }))}
        subtotal={base.subtotal}
        discount={base.discount}
        promoLabel={base.promoLabel}
        freeShipPromo={freeShipPromo}
        delivery={zone && !zone.isPickup ? { fee: zone.feeCents, freeOver: zone.freeOverCents } : { fee: 0, freeOver: null }}
        payments={{ cod: settings.codEnabled, card: settings.cardOnDelivery, online: settings.onlinePayments }}
        defaults={{
          name: user?.name ?? "", phone: user?.phone ?? "",
          city: address?.city ?? settings.city ?? "", street: [address?.street, address?.apartment].filter(Boolean).join(", "),
        }}
      />
    </div>
  );
}
