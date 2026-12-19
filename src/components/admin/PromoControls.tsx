"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { createPromo, deleteBanner, deletePromo, moveBanner, saveBanner, toggleBanner } from "@/app/actions/admin-store";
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

type B = { id: string; slot: string; eyebrow: string; title: string; subtitle: string; linkLabel: string; href: string; theme: string; image: string; startsAt: string; eyebrowAr: string; titleAr: string; subtitleAr: string; linkLabelAr: string };

export function BannerOrder({ id, first, last }: { id: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const btn = "grid h-8 w-8 place-items-center rounded-lg border border-line text-muted hover:text-ink disabled:opacity-30";
  return (
    <span className="flex gap-1">
      <button type="button" aria-label="Move earlier" disabled={first || pending} onClick={() => start(() => moveBanner(id, -1))} className={btn}><ChevronLeft size={16} /></button>
      <button type="button" aria-label="Move later" disabled={last || pending} onClick={() => start(() => moveBanner(id, 1))} className={btn}><ChevronRight size={16} /></button>
    </span>
  );
}

export function BannerForm({ banner, links }: { banner?: B; links: { href: string; label: string }[] }) {
  const [state, action, pending] = useActionState(saveBanner, null);
  const [imgErr, setImgErr] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, startDelete] = useTransition();
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setImgErr("");
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const small = await shrinkFormImages(fd);
      startTransition(() => action(small));
    } catch (err) {
      setImgErr(err instanceof Error ? err.message : "This photo can't be read.");
    } finally {
      setBusy(false);
    }
  }
  const shown = preview ?? banner?.image;
  return (
    <form onSubmit={submit} className="rounded-[16px] border border-orange/40 bg-white p-5">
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
        <div className="md:col-span-2">
          <label className="label" htmlFor="bn-href">Links to</label>
          <input id="bn-href" name="href" list="bn-links" defaultValue={banner?.href ?? "/shop"} placeholder="/shop" className="field" />
          <datalist id="bn-links">{links.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</datalist>
          <p className="mt-1 text-[11px] text-muted">Pick a page from the list, or paste a link from this store.</p>
        </div>
        <details className="rounded-xl border border-line p-3 md:col-span-3" open={!!(banner?.titleAr || banner?.eyebrowAr || banner?.subtitleAr || banner?.linkLabelAr)}>
          <summary className="cursor-pointer text-[13px] font-semibold">Arabic texts (optional — empty boxes show the English text)</summary>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2"><label className="label" htmlFor="bn-titlear">Headline in Arabic (Enter = new line)</label><textarea id="bn-titlear" name="titleAr" dir="rtl" lang="ar" rows={2} maxLength={80} defaultValue={banner?.titleAr} className="field" /></div>
            <div><label className="label" htmlFor="bn-eyear">Small label in Arabic</label><input id="bn-eyear" name="eyebrowAr" dir="rtl" lang="ar" maxLength={40} defaultValue={banner?.eyebrowAr} className="field" /></div>
            <div><label className="label" htmlFor="bn-llar">Button text in Arabic</label><input id="bn-llar" name="linkLabelAr" dir="rtl" lang="ar" maxLength={30} defaultValue={banner?.linkLabelAr} className="field" /></div>
            <div className="md:col-span-2"><label className="label" htmlFor="bn-subar">Subtitle in Arabic</label><input id="bn-subar" name="subtitleAr" dir="rtl" lang="ar" maxLength={200} defaultValue={banner?.subtitleAr} className="field" /></div>
          </div>
        </details>
        <div className="md:col-span-3">
          <label className="label" htmlFor="bn-img">Image {banner ? "(leave empty to keep the current one)" : ""}</label>
          <div className="flex items-center gap-3">
            {shown && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt="" className="h-[72px] w-[72px] shrink-0 rounded-xl border border-line bg-white object-contain p-1" />
            )}
            <input
              id="bn-img" type="file" name="image" accept="image/*" required={!banner}
              onChange={(e) => { const f = e.target.files?.[0]; setPreview((old) => { if (old) URL.revokeObjectURL(old); return f ? URL.createObjectURL(f) : null; }); }}
              className="field !py-2 text-[12px]"
            />
          </div>
          <p className="mt-1 text-[11px] text-muted">Best: a product photo with a clear or white background. Big phone photos are made smaller automatically.</p>
        </div>
      </div>
      <p className="mt-4 rounded-xl bg-[#F7F3EF] p-3 text-[12px] text-muted">
        <b className="text-ink">Where it shows:</b> on phones every live banner is a slide on the homepage, in the order of the list.
        On a computer the first live <b>Main hero</b> is the big banner and the first two live <b>Side banners</b> sit next to it.
      </p>
      {imgErr && <p className="mt-3 text-[13px] text-danger">{imgErr}</p>}
      {state?.error && <p className="mt-3 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-3 text-[13px] text-success">{state.ok}</p>}
      <div className="mt-4 flex gap-2">
        <button disabled={pending || busy} className="btn btn-primary !rounded-xl">{busy ? "Preparing photo…" : pending ? "Saving…" : banner ? "Save banner" : "Add banner"}</button>
        {banner && (
          <button
            type="button" disabled={deleting}
            onClick={() => { if (confirm("Delete this banner?")) startDelete(async () => { await deleteBanner(banner.id); router.push("/admin/promotions?saved=deleted"); }); }}
            className="btn btn-ghost !rounded-xl text-danger"
          >{deleting ? "Deleting…" : "Delete"}</button>
        )}
      </div>
    </form>
  );
}
