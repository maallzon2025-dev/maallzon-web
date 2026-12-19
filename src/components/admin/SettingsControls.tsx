"use client";

import { useActionState, useState, useTransition } from "react";
import Image from "next/image";
import { Banknote, CreditCard, Lock, Plus, Trash2 } from "lucide-react";
import { deleteUnusedImages, deleteZone, inviteStaff, removeStaff, saveSettings, scanUnusedImages } from "@/app/actions/admin-store";

type S = {
  storeName: string; email: string; phone: string; instagram: string; currency: string; usdRate: number; address: string; city: string;
  legalName: string; tradeLicence: string; vatTrn: string;
  openingHours: string; isOpen: boolean; freeDeliveryOver: string; codEnabled: boolean; cardOnDelivery: boolean;
};
type Z = { id: string; name: string; fee: string; time: string; enabled: boolean; isPickup: boolean };

const box = "rounded-[16px] border border-line bg-white p-5";
const TABS = [["general", "General"], ["delivery", "Delivery"], ["payments", "Payments"], ["staff", "Staff & roles"]];

export function SettingsForm({ settings: s, zones: initialZones }: { settings: S; zones: Z[] }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  const [zones, setZones] = useState(initialZones);
  const [, start] = useTransition();
  return (
    <form action={action} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(([id, l], i) => <a key={id} href={`#${id}`} className={`rounded-full border px-4 py-2 text-[12px] font-semibold ${i === 0 ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>{l}</a>)}
        </div>
        <button disabled={pending} className="btn btn-primary btn-sm !rounded-lg">{pending ? "Saving…" : "Save settings"}</button>
      </div>
      {state?.error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] font-semibold text-danger">{state.error}</p>}
      {state?.ok && !pending && <p role="status" className="rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">{state.ok}</p>}

      <section id="general" className={`${box} scroll-mt-24`}>
        <h2 className="mb-4 text-[15px] font-bold">General</h2>
        <div className="mb-4 flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-peach"><Image src="/brand/logo-mark.png" alt="" width={34} height={42} /></span>
          <span><b className="block text-[13px]">Store logo</b><span className="text-[11px] text-muted">To change the logo, replace the files in /public/brand.</span></span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div><label className="label" htmlFor="st-name">Store name</label><input id="st-name" name="storeName" defaultValue={s.storeName} className="field" /></div>
          <div><label className="label" htmlFor="st-email">Contact email</label><input id="st-email" name="email" type="email" defaultValue={s.email} className="field" /></div>
          <div><label className="label" htmlFor="st-phone">Phone / WhatsApp</label><input id="st-phone" name="phone" defaultValue={s.phone} placeholder="[PHONE]" className="field" /></div>
          <div><label className="label" htmlFor="st-ig">Instagram</label><input id="st-ig" name="instagram" defaultValue={s.instagram} className="field" /></div>
          <div>
            <label className="label" htmlFor="st-cur">Currency</label>
            <select id="st-cur" name="currency" defaultValue={s.currency} className="field">
              <option value="AED">UAE dirham (AED)</option><option value="USD">US dollar ($)</option><option value="TJS">Tajik somoni (SM)</option><option value="EUR">Euro (€)</option><option value="RUB">Russian rouble (₽)</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="st-usd">US dollar rate (AED for 1 USD)</label>
            <input id="st-usd" name="usdRate" type="number" step="0.0001" min="0.01" defaultValue={s.usdRate} className="field" />
            <span className="mt-1 block text-[11px] text-muted">Shoppers who pick USD see prices at this rate. Orders are still charged in AED.</span>
          </div>
          <div><label className="label" htmlFor="st-addr">Store address</label><input id="st-addr" name="address" defaultValue={s.address} placeholder="[STORE ADDRESS]" className="field" /></div>
          <div><label className="label" htmlFor="st-city">City</label><input id="st-city" name="city" defaultValue={s.city} placeholder="[YOUR CITY]" className="field" /></div>
          <div><label className="label" htmlFor="st-hours">Opening hours</label><input id="st-hours" name="openingHours" defaultValue={s.openingHours} placeholder="Every day 9:00–23:00" className="field" /></div>
        </div>
        <h3 className="mt-5 mb-1 text-[13px] font-bold">Company details</h3>
        <p className="mb-3 text-[11px] text-muted">Shown in the store footer and on invoices. Empty boxes are not shown.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label" htmlFor="st-legal">Legal company name</label><input id="st-legal" name="legalName" maxLength={200} defaultValue={s.legalName} className="field" /></div>
          <div><label className="label" htmlFor="st-lic">Trade licence number</label><input id="st-lic" name="tradeLicence" maxLength={60} defaultValue={s.tradeLicence} className="field" /></div>
          <div><label className="label" htmlFor="st-trn">VAT TRN</label><input id="st-trn" name="vatTrn" maxLength={30} defaultValue={s.vatTrn} className="field" /></div>
        </div>
        <label className="mt-4 flex items-center justify-between rounded-xl bg-[#F6F1EC] p-4">
          <span><b className="block text-[13px]">Store is open for orders</b><span className="text-[11px] text-muted">Turn off to show a “back soon” notice and pause checkout.</span></span>
          <input type="checkbox" name="isOpen" defaultChecked={s.isOpen} className="h-[18px] w-[18px] accent-orange" />
        </label>
      </section>

      <section id="delivery" className={`${box} scroll-mt-24`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold">Delivery zones</h2>
          <button type="button" onClick={() => setZones([...zones, { id: `new${Date.now()}`, name: "", fee: "", time: "", enabled: true, isPickup: false }])} className="btn btn-ghost btn-sm !rounded-lg"><Plus size={13} /> Add zone</button>
        </div>
        <p className="mb-3 rounded-xl bg-[#F6F1EC] p-3 text-[12px] text-muted">Every order pays the fee of the <b className="text-ink">first zone that is on and is not pick-up</b>. Its time is shown in the store. Free delivery uses the amount below the table.</p>
        <div className="overflow-x-auto">
          <table className="stack w-full min-w-[640px] text-[13px]">
            <thead><tr className="border-b border-line text-left text-[11px] text-muted"><th className="py-2 font-medium">Zone</th><th className="font-medium">Fee</th><th className="font-medium">Time</th><th className="font-medium">Pick-up</th><th className="font-medium">On</th><th /></tr></thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id} className="border-b border-line last:border-0">
                  <td className="py-2 pr-2 max-sm:w-full"><input type="hidden" name="zoneId" value={z.id} /><input aria-label="Zone name" name={`zoneName_${z.id}`} defaultValue={z.name} placeholder="Zone name" className="field !py-1.5" /></td>
                  <td className="pr-2"><input aria-label="Fee" name={`zoneFee_${z.id}`} defaultValue={z.fee} placeholder="0.00" className="field !w-24 !py-1.5" /></td>
                  <td className="pr-2"><input aria-label="Delivery time" name={`zoneTime_${z.id}`} defaultValue={z.time} placeholder="[TIME]" className="field !w-32 !py-1.5" /></td>
                  <td><input aria-label="Pick-up" type="checkbox" name={`zonePickup_${z.id}`} defaultChecked={z.isPickup} className="h-4 w-4 accent-orange" /><span className="ml-1.5 sm:hidden">Pick-up</span></td>
                  <td><input aria-label="Enabled" type="checkbox" name={`zoneOn_${z.id}`} defaultChecked={z.enabled} className="h-[18px] w-[18px] accent-orange" /><span className="ml-1.5 sm:hidden">On</span></td>
                  <td className="max-sm:ms-auto">
                    <button type="button" aria-label="Delete zone" onClick={() => { if (!z.id.startsWith("new") && !confirm(`Delete zone “${z.name}”?`)) return; setZones(zones.filter((x) => x.id !== z.id)); if (!z.id.startsWith("new")) start(() => deleteZone(z.id)); }} className="p-1.5 text-muted hover:text-danger"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 max-w-[260px]"><label className="label" htmlFor="st-free">Free delivery for orders over</label><input id="st-free" name="freeDeliveryOver" defaultValue={s.freeDeliveryOver} inputMode="decimal" className="field" /><span className="mt-1 block text-[11px] text-muted">0 = no free delivery.</span></div>
      </section>

      <section id="payments" className={`${box} scroll-mt-24`}>
        <h2 className="mb-4 text-[15px] font-bold">Payment methods</h2>
        <label className="flex items-center gap-3 rounded-xl border border-line p-4 text-[13px] font-semibold"><Banknote size={17} className="text-orange" /> <span className="flex-1">Cash on delivery</span><input type="checkbox" name="codEnabled" defaultChecked={s.codEnabled} className="h-[18px] w-[18px] accent-orange" /></label>
        <label className="mt-2 flex items-center gap-3 rounded-xl border border-line p-4 text-[13px] font-semibold"><CreditCard size={17} className="text-orange" /> <span className="flex-1">Card on delivery (terminal)</span><input type="checkbox" name="cardOnDelivery" defaultChecked={s.cardOnDelivery} className="h-[18px] w-[18px] accent-orange" /></label>
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-dashed border-line-2 p-4">
          <Lock size={17} className="text-muted" />
          <span className="flex-1"><b className="block text-[13px]">Online card payments</b><span className="text-[11px] text-muted">Needs a payment provider account (e.g. Stripe or a local bank). Ask your developer to connect it.</span></span>
          <span className="rounded-lg bg-ink px-3 py-2 text-[11px] font-semibold text-white">Not connected</span>
        </div>
      </section>
    </form>
  );
}

type Staff = { id: string; name: string; email: string; role: string };
const ROLE: Record<string, [string, string, string]> = {
  OWNER: ["Owner", "bg-ink text-white", "Everything"],
  MANAGER: ["Manager", "bg-peach text-orange-deep", "Orders, products, customers, promotions"],
  COURIER: ["Courier", "bg-info-soft text-info", "Assigned orders"],
};

export function StaffPanel({ staff, meId }: { staff: Staff[]; meId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(inviteStaff, null);
  const [, start] = useTransition();
  return (
    <section id="staff" className={`${box} mt-4 scroll-mt-24`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">Staff &amp; roles</h2>
        <button type="button" onClick={() => setOpen(!open)} className="btn btn-ghost btn-sm !rounded-lg">+ Invite</button>
      </div>
      {open && (
        <form action={action} className="mb-4 grid gap-2 rounded-xl bg-[#F6F1EC] p-4 sm:grid-cols-[1fr_1fr_150px_auto]">
          <input name="name" required placeholder="Name" aria-label="Name" className="field" />
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className="field" />
          <select name="role" aria-label="Role" className="field"><option value="MANAGER">Manager</option><option value="COURIER">Courier</option></select>
          <button disabled={pending} className="btn btn-primary !rounded-xl">Add</button>
          {state?.error && <p className="text-[13px] text-danger sm:col-span-4">{state.error}</p>}
          {state?.ok && (
            <p className="text-[13px] text-success sm:col-span-4">
              {state.ok} One-time password: <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink">{state.password}</code> — give it to them privately; they sign in at /admin/login.
            </p>
          )}
        </form>
      )}
      <div className="overflow-x-auto">
        <table className="stack w-full min-w-[560px] text-[13px]">
          <thead><tr className="border-b border-line text-left text-[11px] text-muted"><th className="py-2 font-medium">Name</th><th className="font-medium">Email</th><th className="font-medium">Role</th><th className="font-medium">Can see</th><th /></tr></thead>
          <tbody>
            {staff.map((u) => {
              const [label, cls, can] = ROLE[u.role];
              return (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="py-3 font-semibold">{u.name}</td>
                  <td className="max-sm:order-last max-sm:w-full">{u.email}</td>
                  <td><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${cls}`}>{label}</span></td>
                  <td className="text-muted max-sm:!hidden">{can}</td>
                  <td className="text-right max-sm:ms-auto">
                    {u.id !== meId && u.role !== "OWNER" && (
                      <button type="button" onClick={() => { if (confirm(`Remove ${u.name} from staff?`)) start(() => removeStaff(u.id)); }} className="text-[12px] font-semibold text-danger">Remove</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

type Unused = { url: string; size: number; uploadedAt: string };
const mb = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Finds uploaded photos nothing uses any more (old banners, deleted categories and products) and deletes them. */
export function UnusedImagesPanel() {
  const [list, setList] = useState<Unused[] | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const scan = () => start(async () => {
    setMsg(null);
    const r = await scanUnusedImages();
    if ("error" in r) { setMsg({ error: r.error }); return; }
    setList(r.images);
  });
  const remove = () => {
    if (!list?.length) return;
    if (!confirm(`Delete ${list.length} unused photo${list.length === 1 ? "" : "s"} for good? This cannot be undone.`)) return;
    start(async () => {
      const r = await deleteUnusedImages(list.map((i) => i.url));
      if ("error" in r) { setMsg({ error: r.error }); return; }
      setList(null);
      setMsg({ ok: `${r.deleted} photo${r.deleted === 1 ? "" : "s"} deleted.` });
    });
  };
  const total = list?.reduce((s, i) => s + i.size, 0) ?? 0;
  return (
    <section id="photos" className={`${box} mt-4 scroll-mt-24`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold">Unused photos</h2>
          <p className="text-[13px] text-muted">Photos of deleted categories, banners and products that are still in storage. Photos used anywhere, including past orders, are never listed.</p>
        </div>
        <button type="button" disabled={pending} onClick={scan} className="btn btn-ghost btn-sm !rounded-lg">{pending && !list ? "Checking…" : "Check"}</button>
      </div>
      {msg?.ok && <p className="mt-3 text-[13px] text-success">{msg.ok}</p>}
      {msg?.error && <p className="mt-3 text-[13px] text-danger">{msg.error}</p>}
      {list && (list.length === 0 ? (
        <p className="mt-3 text-[13px] text-success">No unused photos. Storage is clean.</p>
      ) : (
        <div className="mt-4">
          <p className="text-[13px]"><b>{list.length}</b> unused photo{list.length === 1 ? "" : "s"} · {mb(total)}</p>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {list.slice(0, 48).map((i) => (
              <a key={i.url} href={i.url} target="_blank" rel="noreferrer" title={`${mb(i.size)} · ${i.uploadedAt.slice(0, 10)}`} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-white">
                <Image src={i.url} alt="" fill sizes="80px" unoptimized className="object-contain" />
              </a>
            ))}
          </div>
          {list.length > 48 && <p className="mt-2 text-[12px] text-muted">and {list.length - 48} more</p>}
          <button type="button" disabled={pending} onClick={remove} className="btn btn-sm mt-4 !rounded-lg bg-danger text-white"><Trash2 size={13} /> {pending ? "Deleting…" : `Delete ${list.length} photo${list.length === 1 ? "" : "s"}`}</button>
        </div>
      ))}
    </section>
  );
}
