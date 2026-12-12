import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { PageHead } from "@/components/admin/ui";
import { SettingsForm, StaffPanel } from "@/components/admin/SettingsControls";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await requireStaff(["OWNER"]);
  const [s, zones, staff] = await Promise.all([
    getSettings(),
    db.deliveryZone.findMany({ orderBy: { sortOrder: "asc" } }),
    db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER", "COURIER"] } }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true } }),
  ]);
  return (
    <>
      <PageHead title="Settings" sub="Store details, delivery, payments and staff" />
      <SettingsForm
        settings={{
          storeName: s.storeName, email: s.email, phone: s.phone, instagram: s.instagram, currency: s.currency, usdRate: s.usdRate, address: s.address, city: s.city,
          openingHours: s.openingHours, isOpen: s.isOpen, freeDeliveryOver: (s.freeDeliveryOver / 100).toFixed(2), codEnabled: s.codEnabled, cardOnDelivery: s.cardOnDelivery,
        }}
        zones={zones.map((z) => ({ id: z.id, name: z.name, fee: (z.feeCents / 100).toFixed(2), free: z.freeOverCents != null ? (z.freeOverCents / 100).toFixed(2) : "", time: z.time, enabled: z.enabled, isPickup: z.isPickup }))}
      />
      <StaffPanel staff={staff} meId={me.id} />
    </>
  );
}
