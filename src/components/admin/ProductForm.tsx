"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Eye, ImageUp, Plus, Trash2, X } from "lucide-react";
import { deleteProduct, saveProduct } from "@/app/actions/admin-catalog";
import { money } from "@/lib/format";
import { StatusPill } from "./StatusPill";
import { shrinkImage } from "@/lib/shrink-image";
import { OPTION_NAMES } from "@/lib/options";

type Variant = { id?: string; group: "Pack"; name: string; price: string; stock: number | string; sku: string };
export type ProductData = {
  id: string; name: string; slug: string; description: string; descriptionAr: string; details: string; detailsAr: string; brand: string; categoryId: string;
  price: string; oldPrice: string; cost: string; sku: string; barcode: string; stock: number; lowStockAt: number; hideWhenOut: boolean;
  status: string; bestSeller: boolean; isNew: boolean; badge: string; tags: string[]; size: string; sugarFree: boolean; tint: string;
  gallery: string[]; seoTitle: string; seoDesc: string; variants: Variant[]; optionName: string; optionBase: string;
};

const box = "rounded-[16px] border border-line bg-white p-5";
const h2 = "mb-4 text-[15px] font-bold";
const TINTS = ["#FFE9DA", "#FDE3E7", "#F3E6DA", "#FFF1C9", "#E3EEFC", "#E5F4E8", "#EFE6F7"];

export function ProductForm({ product, categories, justSaved }: { product: ProductData | null; categories: { id: string; name: string; food: boolean }[]; justSaved: string }) {
  const [state, action, pending] = useActionState(saveProduct, justSaved ? { ok: justSaved } : null);
  const p = product;
  const [name, setName] = useState(p?.name ?? "");
  const [slug, setSlug] = useState(p?.slug ?? "");
  const [desc, setDesc] = useState(p?.description ?? "");
  const [price, setPrice] = useState(p?.price ?? "");
  const [oldPrice, setOldPrice] = useState(p?.oldPrice ?? "");
  const [cost, setCost] = useState(p?.cost ?? "");
  const [sku, setSku] = useState(p?.sku ?? "");
  const [tags, setTags] = useState<string[]>(p?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [gallery, setGallery] = useState<string[]>(p?.gallery ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [variants, setVariants] = useState<Variant[]>(p?.variants ?? []);
  const [optionName, setOptionName] = useState(p?.optionName ?? "Pack");
  const example = OPTION_NAMES.find(([n]) => n === optionName)?.[1] ?? "";
  // drink size and "sugar free" are asked only for food and drinks; a new product follows its category until the box is clicked
  const [food, setFood] = useState(!!(p?.size || p?.sugarFree));
  const [foodTouched, setFoodTouched] = useState(!!p);
  const tint = p?.tint ?? TINTS[0]; // product photos are shown on white now; the stored colour is kept as is
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);


  const num = (s: string) => parseFloat(s.replace(/[^\d.]/g, "")) || 0;
  const profit = num(price) - num(cost);
  const margin = num(price) ? (profit / num(price)) * 100 : 0;
  const off = num(oldPrice) > num(price) && num(price) ? Math.round((1 - num(price) / num(oldPrice)) * 100) : 0;
  const autoSlug = slugify(name);
  const pageUrl = slug || autoSlug;

  // photos are made smaller in the browser right away, so the form never sends more than the server accepts
  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setLocalError("");
    setBusy(true);
    const ok: File[] = [];
    for (const f of [...list]) {
      if (!f.type.startsWith("image/") && !/\.(heic|heif)$/i.test(f.name)) { setLocalError(`“${f.name}” is not a photo.`); continue; }
      try { ok.push(await shrinkImage(f)); } catch (e) { setLocalError(e instanceof Error ? e.message : "This photo can't be read."); }
    }
    setFiles((cur) => [...cur, ...ok].slice(0, 8 - gallery.length));
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    // sent by hand (not <form action>) so a failed save keeps everything that was typed and picked
    e.preventDefault();
    if (busy) return;
    if (!gallery.length && !files.length) { setLocalError("Add at least one image."); return; }
    if (files.reduce((n, f) => n + f.size, 0) > 3.5 * 1024 * 1024) { setLocalError("These photos are too big to send together. Save with fewer new photos, then add the rest."); return; }
    setLocalError("");
    const fd = new FormData(e.currentTarget);
    files.forEach((f) => fd.append("newImages", f));
    startTransition(() => action(fd));
  };
  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/,/g, "");
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput("");
  };

  return (
    <form onSubmit={submit}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <input type="hidden" name="gallery" value={JSON.stringify(gallery)} />
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <input type="hidden" name="tags" value={tags.join(",")} />
      <input type="hidden" name="tint" value={tint} />
      <input ref={fileRef} type="file" multiple accept="image/*" className="hidden" onChange={(e) => { addFiles(e.target.files); }} />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/products" className="mb-1 block text-[12px] font-semibold text-orange-deep">← Products</Link>
          <h1 className="flex flex-wrap items-center gap-3 text-[26px] font-bold tracking-tight">{p ? p.name : "Add product"} {p && <StatusPill status={p.status} />}</h1>
        </div>
        <div className="flex gap-2">
          {p && <Link href={`/product/${p.slug}`} target="_blank" className="btn btn-ghost btn-sm !rounded-lg"><Eye size={14} /> Preview</Link>}
          <Link href="/admin/products" className="btn btn-ghost btn-sm !rounded-lg">Discard</Link>
          <button disabled={pending || busy} className="btn btn-primary btn-sm !rounded-lg">{pending ? "Saving…" : busy ? "Preparing photos…" : p ? "Save changes" : "Create product"}</button>
        </div>
      </div>
      {(localError || (state?.error && !pending)) && <p role="alert" className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-[13px] font-semibold text-danger">{localError || state?.error}</p>}
      {state?.ok && !pending && <p role="status" className="mb-4 rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">{state.ok}</p>}

      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className={box}>
            <h2 className={h2}>Basic information</h2>
            <label className="label" htmlFor="pf-name">Product name</label>
            <input id="pf-name" name="name" required value={name} onChange={(e) => setName(e.target.value)} className="field" />
            <label className="label mt-4" htmlFor="pf-desc">Description</label>
            <textarea id="pf-desc" name="description" rows={5} value={desc} onChange={(e) => setDesc(e.target.value)} className="field" placeholder="What is it, who is it for, what makes it good…" />
            <label className="label mt-4" htmlFor="pf-descar">Description in Arabic (optional)</label>
            <textarea id="pf-descar" name="descriptionAr" dir="rtl" lang="ar" rows={4} defaultValue={p?.descriptionAr} className="field" placeholder="الوصف بالعربية" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="pf-det">Short facts (one per line)</label><textarea id="pf-det" name="details" rows={4} defaultValue={p?.details} className="field" placeholder={"Size: 20 × 10 cm\nWeight: 250 g\nWarranty: 1 year"} /></div>
              <div><label className="label" htmlFor="pf-detar">Short facts in Arabic (optional)</label><textarea id="pf-detar" name="detailsAr" dir="rtl" lang="ar" rows={4} defaultValue={p?.detailsAr} className="field" /></div>
            </div>
            <p className="mt-1 text-[11px] text-muted">Empty Arabic boxes show the English text in the Arabic store.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pf-cat">Category</label>
                <select id="pf-cat" name="categoryId" required defaultValue={p?.categoryId ?? ""} onChange={(e) => { if (!foodTouched) setFood(!!categories.find((c) => c.id === e.target.value)?.food); }} className="field">
                  <option value="" disabled>Choose…</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <a href="/admin/categories" target="_blank" className="mt-1.5 inline-block text-[12px] font-semibold text-orange-deep">+ New category</a>
              </div>
              <div><label className="label" htmlFor="pf-brand">Brand</label><input id="pf-brand" name="brand" defaultValue={p?.brand} placeholder="Optional" className="field" /></div>
            </div>
            <label className="mt-4 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={food} onChange={(e) => { setFood(e.target.checked); setFoodTouched(true); }} className="h-4 w-4 accent-orange" /> This is food or a drink</label>
            {food && <div className="mt-3 grid items-end gap-3 rounded-xl bg-[#F6F1EC] p-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pf-size">Drink size (for the shop filter)</label>
                <select id="pf-size" name="size" defaultValue={p?.size ?? ""} className="field">
                  <option value="">Not a drink</option><option value="250">250 ml</option><option value="330">330 ml</option><option value="500">473–500 ml</option><option value="PACK">Multipack</option>
                </select>
              </div>
              <label className="flex items-center gap-2 py-2.5 text-[13px]"><input type="checkbox" name="sugarFree" defaultChecked={p?.sugarFree} className="h-4 w-4 accent-orange" /> Sugar free</label>
            </div>}
          </section>

          <section className={box}>
            <h2 className={h2}>Images</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {gallery.map((src, i) => (
                <div key={src} className={`group relative aspect-square overflow-hidden rounded-xl border-2 bg-white ${i === 0 ? "border-orange" : "border-line"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-contain p-2" />
                  {i === 0 ? <span className="absolute bottom-2 left-2 rounded-md bg-ink px-2 py-0.5 text-[10px] font-bold text-white">Main</span> : (
                    <button type="button" onClick={() => setGallery([src, ...gallery.filter((g) => g !== src)])} className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100">Make main</button>
                  )}
                  <button type="button" aria-label="Remove image" onClick={() => setGallery(gallery.filter((g) => g !== src))} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 shadow-sm [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"><X size={13} /></button>
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-xl border-2 border-dashed border-orange/50 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-contain p-2" />
                  <span className="absolute bottom-2 left-2 rounded-md bg-orange px-2 py-0.5 text-[10px] font-bold text-white">{!gallery.length && i === 0 ? "Main · new" : "New"}</span>
                  <button type="button" aria-label="Remove image" onClick={() => setFiles(files.filter((_, k) => k !== i))} className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white/90"><X size={12} /></button>
                </div>
              ))}
              {gallery.length + files.length < 8 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
                  className="col-span-2 grid aspect-[2/1] place-items-center rounded-xl border-2 border-dashed border-orange/40 bg-cream text-center sm:aspect-auto"
                >
                  <span><ImageUp size={20} className="mx-auto text-orange" /><b className="mt-2 block text-[13px]">Drop images or browse</b><span className="text-[11px] text-muted">{busy ? "Preparing photos…" : "JPG, PNG or WebP — big photos are made smaller automatically"}</span></span>
                </button>
              )}
            </div>
          </section>

          <section className={box}>
            <h2 className={h2}>Pricing</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label" htmlFor="pf-price">Price</label><input id="pf-price" name="price" required inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className="field" /></div>
              <div><label className="label" htmlFor="pf-old">Old price (crossed out)</label><input id="pf-old" name="oldPrice" inputMode="decimal" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} placeholder="Optional" className="field" /></div>
              <div><label className="label" htmlFor="pf-cost">Cost per item</label><input id="pf-cost" name="cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Optional" className="field" /></div>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              {num(cost) > 0 && <>Profit <b className="text-ink">{money(Math.round(profit * 100))}</b> · Margin <b className="text-ink">{margin.toFixed(1)}%</b>{off ? " · " : ""}</>}
              {off > 0 && <>Shown as “−{off}%” in the store</>}
            </p>
          </section>

          <section id="inventory" className={`${box} scroll-mt-24`}>
            <h2 className={h2}>Inventory</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label" htmlFor="pf-sku">SKU</label><input id="pf-sku" name="sku" required value={sku} onChange={(e) => setSku(e.target.value)} className="field" /></div>
              <div><label className="label" htmlFor="pf-bar">Barcode</label><input id="pf-bar" name="barcode" defaultValue={p?.barcode} placeholder="EAN / UPC" className="field" /></div>
              <div><label className="label" htmlFor="pf-stock">In stock</label><input id="pf-stock" name="stock" type="number" min={0} defaultValue={p?.stock ?? 0} className="field" /></div>
              <div><label className="label" htmlFor="pf-low">Low-stock alert at</label><input id="pf-low" name="lowStockAt" type="number" min={0} defaultValue={p?.lowStockAt ?? 10} className="field" /></div>
            </div>
            <label className="mt-4 flex items-center gap-2 text-[13px]"><input type="checkbox" name="hideWhenOut" defaultChecked={p?.hideWhenOut ?? true} className="h-4 w-4 accent-orange" /> Hide from the store when out of stock</label>
          </section>

          <section className={box}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-bold">Options (size, colour, pack…)</h2>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => setVariants([...variants, { group: "Pack", name: "", price: price || "", stock: 0, sku: `${sku}-${variants.length + 1}` }])} className="btn btn-ghost btn-sm !rounded-lg"><Plus size={13} /> Add option</button>
              </div>
            </div>
            <p className="mb-4 text-[12px] text-muted">For a product that comes in several kinds. Each option has its own price and stock.</p>
            {variants.length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="pf-optn">What do customers choose?</label>
                  <select id="pf-optn" name="optionName" value={optionName} onChange={(e) => setOptionName(e.target.value)} className="field">
                    {OPTION_NAMES.map(([n]) => <option key={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="pf-optb">The main product is…</label>
                  <input id="pf-optb" name="optionBase" maxLength={40} required={optionName !== "Pack"} defaultValue={p?.optionBase} placeholder={{ Pack: "Single", Size: "Small", Colour: "Black", Flavour: "Original", Weight: "250 g", Model: "Standard" }[optionName] ?? "First option"} className="field" />
                </div>
                <p className="text-[11px] text-muted sm:col-span-2">The main product uses the price and stock above. Add only the other options below.</p>
              </div>
            )}
            {variants.length ? (
              <div className="overflow-x-auto">
                <table className="stack w-full min-w-[520px] text-[13px]">
                  <thead><tr className="border-b border-line text-left text-[11px] text-muted"><th className="py-2 font-medium">{optionName}</th><th className="font-medium">Price</th><th className="font-medium">Stock</th><th className="font-medium">SKU</th><th /></tr></thead>
                  <tbody>
                    {variants.map((v, i) => {
                      const set = (patch: Partial<Variant>) => setVariants(variants.map((x, k) => (k === i ? { ...x, ...patch } : x)));
                      return (
                        <tr key={i} className="border-b border-line last:border-0">
                          <td className="py-2 pr-2 max-sm:w-full"><input aria-label="Option name" maxLength={40} value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder={example} className="field !py-1.5" /></td>
                          <td className="pr-2"><span className="label sm:hidden">Price</span><input aria-label="Option price" value={v.price} onChange={(e) => set({ price: e.target.value })} inputMode="decimal" className="field !w-24 !py-1.5" /></td>
                          <td className="pr-2"><span className="label sm:hidden">Stock</span><input aria-label="Option stock" type="number" min={0} value={v.stock} onChange={(e) => set({ stock: e.target.value })} className="field !w-20 !py-1.5" /></td>
                          <td className="pr-2 max-sm:min-w-0 max-sm:flex-1"><span className="label sm:hidden">SKU</span><input aria-label="Option SKU" value={v.sku} onChange={(e) => set({ sku: e.target.value })} className="field !py-1.5 text-muted" /></td>
                          <td className="max-sm:self-end max-sm:pb-1"><button type="button" aria-label="Remove option" onClick={() => setVariants(variants.filter((_, k) => k !== i))} className="p-1.5 text-muted hover:text-danger"><Trash2 size={15} /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-[13px] text-muted">No options — the product is sold as it is.</p>}
          </section>
        </div>

        <div className="space-y-4">
          <section className={box}>
            <h2 className={h2}>Status</h2>
            <select name="status" defaultValue={p?.status ?? "ACTIVE"} className="field" aria-label="Status">
              <option value="ACTIVE">Active — visible in store</option>
              <option value="DRAFT">Draft — not visible</option>
              <option value="HIDDEN">Hidden — archived</option>
            </select>
            <label className="mt-3 flex items-center justify-between text-[13px]">Add to “New arrivals” on the homepage <input type="checkbox" name="isNew" defaultChecked={p?.isNew} className="h-4 w-4 accent-orange" /></label>
            <label className="mt-2 flex items-center justify-between text-[13px]">Add to “Best sellers” <input type="checkbox" name="bestSeller" defaultChecked={p?.bestSeller} className="h-4 w-4 accent-orange" /></label>
          </section>

          <section className={box}>
            <h2 className={h2}>Label & tags</h2>
            <label className="label" htmlFor="pf-badge">Badge</label>
            <select id="pf-badge" name="badge" defaultValue={p?.badge ?? ""} className="field">
              <option value="">None</option>
              <option value="SALE">Sale (auto % off)</option>
              <option>Bestseller</option><option>New</option>
              {(food || p?.badge === "Zero sugar") && <option>Zero sugar</option>}{(food || p?.badge === "Healthy") && <option>Healthy</option>}
            </select>
            <p className="label mt-4">Tags</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#F1EBE5] px-2.5 py-1 text-[11px]">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}><X size={11} /></button></span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }}
                onBlur={addTag}
                placeholder="+ Add tag"
                aria-label="Add tag"
                className="w-24 rounded-full border border-line-2 px-2.5 py-1 text-[11px] outline-none"
              />
            </div>
          </section>

          <section className={box}>
            <h2 className={h2}>Search engine listing</h2>
            <label className="label" htmlFor="pf-slug">Page URL</label>
            <div className="field flex items-center !py-0"><span className="text-muted">/product/</span><input id="pf-slug" name="slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder={autoSlug} className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" /></div>
            <label className="label mt-3" htmlFor="pf-seot">Title</label>
            <input id="pf-seot" name="seoTitle" defaultValue={p?.seoTitle} placeholder={`${name || "Product"} — Maallzon`} className="field" />
            <label className="label mt-3" htmlFor="pf-seod">Description</label>
            <textarea id="pf-seod" name="seoDesc" rows={2} defaultValue={p?.seoDesc} placeholder={desc.slice(0, 150)} className="field" />
            <div className="mt-3 rounded-xl bg-[#F6F1EC] p-3 text-[12px]">
              <p className="text-[#1a4fb5]">{name || "Product name"} — Maallzon</p>
              <p className="text-success">maallzon.com/product/{pageUrl}</p>
              <p className="line-clamp-2 text-muted">{desc || "Description"}</p>
            </div>
          </section>

          {p && (
            <button
              type="button"
              onClick={() => { if (confirm("Delete this product? If it has past orders it will be hidden instead.")) deleteProduct(p.id); }}
              className="w-full rounded-[14px] border border-line bg-white py-3 text-[13px] font-semibold text-danger"
            >
              Delete product
            </button>
          )}
        </div>
      </div>
      {/* on phones the form is long: a second save button at the end, so nobody has to scroll back up */}
      {(localError || (state?.error && !pending)) && <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[13px] font-semibold text-danger xl:hidden">{localError || state?.error}</p>}
      <button disabled={pending || busy} className="btn btn-primary mt-4 w-full !rounded-xl xl:hidden">{pending ? "Saving…" : busy ? "Preparing photos…" : p ? "Save changes" : "Create product"}</button>
    </form>
  );
}

function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
