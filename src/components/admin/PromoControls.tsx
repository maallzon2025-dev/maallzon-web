"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createPromo, deleteBanner, deletePromo, saveBanner, toggleBanner } from "@/app/actions/admin-store";
import { shrinkFormImages } from "@/lib/shrink-image";

export function BannerLive({ id, on }: { id: string; on: boolean }) {
  const [value, setValue] = useState(on);
  const [, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-[12px] font-semibold">
      Live
      <input type="checkbox" checked={value} onChange={() => { const v = !value; setValue(v); start(() => toggleBanner(id, v)); }} className="h-[18px] w-[18px] accent-orange" />
    </label>
  );
}

export function DeletePromo({ id, code }: { id: string; code: string }) {
  const [pending, start] = useTransition();
  return (
    <button aria-label={`Delete ${code}`} disabled={pending} onClick={() => { if (confirm(`Delete code ${code}?`)) start(() => deletePromo(id)); }} className="p-1 text-muted hover:text-danger">
      <Trash2 size={14} />
    </button>
  );
}

export function PromoForm() {
  const [state, action, pending] = useActionState(createPromo, null);
  const [type, setType] = useState("PERCENT");
  return (
    <form action={action} key={state?.ok} className="rounded-[16px] border border-line bg-white p-5">
      <h2 className="mb-4 text-[15px] font-bold">Create discount code</h2>
      <label className="label" htmlFor="pr-code">Code</label>
      <input id="pr-code" name="code" required placeholder="NEWYEAR15" className="field uppercase" />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="pr-type">Type</label>
          <select id="pr-type" name="type" value={type} onChange={(e) => setType(e.target.value)} className="field">
            <option value="PERCENT">Percentage</option><option value="FIXED">Fixed amount</option><option value="FREESHIP">Free delivery</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pr-val">Value</label>
          <input id="pr-val" name="value" disabled={type === "FREESHIP"} placeholder={type === "PERCENT" ? "15%" : type === "FIXED" ? "AED 2.00" : "—"} className="field" />
        </div>
        <div><label className="label" htmlFor="pr-min">Min. order</label><input id="pr-min" name="minOrder" placeholder="AED 0" className="field" /></div>
        <div><label className="label" htmlFor="pr-lim">Usage limit</label><input id="pr-lim" name="usageLimit" inputMode="numeric" placeholder="No limit" className="field" /></div>
        <div><label className="label" htmlFor="pr-st">Starts</label><input id="pr-st" name="startsAt" type="date" className="field" /></div>
        <div><label className="label" htmlFor="pr-en">Ends</label><input id="pr-en" name="endsAt" type="date" className="field" /></div>
      </div>
      <label className="label mt-3" htmlFor="pr-desc">Description (optional)</label>
      <input id="pr-desc" name="description" placeholder="Shown to the customer" className="field" />
      <label className="mt-3 flex items-center gap-2 text-[13px]"><input type="checkbox" name="onePerCustomer" className="h-4 w-4 accent-orange" /> One use per customer</label>
      <label className="mt-2 flex items-center gap-2 text-[13px]"><input type="checkbox" name="firstOrderOnly" className="h-4 w-4 accent-orange" /> First order only</label>
      {state?.error && <p className="mt-3 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-3 text-[13px] text-success">{state.ok}</p>}
      <button disabled={pending} className="btn btn-primary mt-4 w-full !rounded-xl">{pending ? "Creating…" : "Create code"}</button>
    </form>
  );
}

type B = { id: string; slot: string; eyebrow: string; title: string; subtitle: string; linkLabel: string; href: string; theme: string; image: string; startsAt: string };

export function BannerForm({ banner }: { banner?: B }) {
  const [state, action, pending] = useActionState(saveBanner, null);
  const [imgErr, setImgErr] = useState("");
  const router = useRouter();
  return (
    <form action={async (fd) => { setImgErr(""); try { const small = await shrinkFormImages(fd); startTransition(() => action(small)); } catch (e) { setImgErr(e instanceof Error ? e.message : "This photo can't be read."); } }} className="rounded-[16px] border border-orange/40 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">{banner ? "Edit banner" : "New banner"}</h2>
        <Link href="/admin/promotions" className="text-[12px] font-semibold text-muted">Close</Link>
      </div>
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <div className="grid gap-3 md:grid-cols-3">
        <div><label className="label" htmlFor="bn-slot">Position</label><select id="bn-slot" name="slot" defaultValue={banner?.slot ?? "SIDE"} className="field"><option value="HERO">Main hero (big)</option><option value="SIDE">Side banner</option></select></div>
        <div><label className="label" htmlFor="bn-theme">Colour</label><select id="bn-theme" name="theme" defaultValue={banner?.theme ?? "orange"} className="field"><option value="orange">Orange</option><option value="dark">Dark</option><option value="peach">Peach</option></select></div>
        <div><label className="label" htmlFor="bn-start">Start date (optional)</label><input id="bn-start" type="date" name="startsAt" defaultValue={banner?.startsAt} className="field" /></div>
        <div><label className="label" htmlFor="bn-eye">Small label</label><input id="bn-eye" name="eyebrow" defaultValue={banner?.eyebrow} placeholder="New in stock" className="field" /></div>
        <div className="md:col-span-2"><label className="label" htmlFor="bn-title">Headline (Enter = new line)</label><textarea id="bn-title" name="title" rows={2} required defaultValue={banner?.title} placeholder={"Fuel up.\nSnack up."} className="field" /></div>
        <div className="md:col-span-3"><label className="label" htmlFor="bn-sub">Subtitle</label><input id="bn-sub" name="subtitle" defaultValue={banner?.subtitle} className="field" /></div>
        <div><label className="label" htmlFor="bn-ll">Button text</label><input id="bn-ll" name="linkLabel" defaultValue={banner?.linkLabel ?? "Shop now"} className="field" /></div>
        <div><label className="label" htmlFor="bn-href">Links to</label><input id="bn-href" name="href" defaultValue={banner?.href ?? "/shop"} className="field" /></div>
        <div><label className="label" htmlFor="bn-img">Image {banner ? "(leave empty to keep)" : ""}</label><input id="bn-img" type="file" name="image" accept="image/*" className="field !py-2 text-[12px]" /></div>
      </div>
      {imgErr && <p className="mt-3 text-[13px] text-danger">{imgErr}</p>}
      {state?.error && <p className="mt-3 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-3 text-[13px] text-success">{state.ok}</p>}
      <div className="mt-4 flex gap-2">
        <button disabled={pending} className="btn btn-primary !rounded-xl">{pending ? "Saving…" : "Save banner"}</button>
        {banner && (
          <button type="button" onClick={async () => { if (confirm("Delete this banner?")) { await deleteBanner(banner.id); router.push("/admin/promotions"); } }} className="btn btn-ghost !rounded-xl text-danger">Delete</button>
        )}
      </div>
    </form>
  );
}
