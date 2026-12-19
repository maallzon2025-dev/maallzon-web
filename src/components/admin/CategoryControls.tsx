"use client";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, ImageUp } from "lucide-react";
import { deleteCategory, moveCategory, saveCategory, toggleCategoryMenu } from "@/app/actions/admin-catalog";
import { shrinkFormImages } from "@/lib/shrink-image";

const TINTS = ["#FFE1CC", "#FDE3E7", "#F3E6DA", "#F6E7D8", "#E3EEFC", "#FFF1C9"];

export function CategoryRowActions({ id, index, last }: { id: string; index: number; last: boolean }) {
  const [pending, start] = useTransition();
  return (
    <span className="flex items-center gap-1">
      <span className="flex flex-col">
        <button type="button" aria-label="Move up" disabled={pending || index === 0} onClick={() => start(() => moveCategory(id, -1))} className="grid h-6 w-7 place-items-center rounded-md text-muted hover:bg-cream hover:text-ink disabled:opacity-30"><ChevronUp size={16} /></button>
        <button type="button" aria-label="Move down" disabled={pending || last} onClick={() => start(() => moveCategory(id, 1))} className="grid h-6 w-7 place-items-center rounded-md text-muted hover:bg-cream hover:text-ink disabled:opacity-30"><ChevronDown size={16} /></button>
      </span>
      {index + 1}
    </span>
  );
}

export function MenuToggle({ id, on }: { id: string; on: boolean }) {
  const [value, setValue] = useState(on);
  const [, start] = useTransition();
  return (
    <input
      type="checkbox"
      aria-label="Visible in menu"
      checked={value}
      onChange={() => { const v = !value; setValue(v); start(() => toggleCategoryMenu(id, v)); }}
      className="h-[18px] w-[18px] accent-orange"
    />
  );
}

type Cat = { id: string; name: string; description: string; descriptionAr: string; tint: string; image: string | null; showInMenu: boolean; count: number };

export function CategoryForm({ category, others }: { category?: Cat; others: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  const [imgErr, setImgErr] = useState("");
  const [tint, setTint] = useState(category?.tint ?? TINTS[0]);
  const [preview, setPreview] = useState<string | null>(category?.image ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [delMsg, setDelMsg] = useState("");
  const [moveTo, setMoveTo] = useState("");
  const [deleting, startDelete] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // sent by hand (not <form action>) so a failed save keeps what was typed
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setImgErr("");
    const fd = new FormData(e.currentTarget);
    try {
      const small = await shrinkFormImages(fd);
      startTransition(() => action(small));
    } catch (err) {
      setImgErr(err instanceof Error ? err.message : "This photo can't be read.");
    }
  };
  const remove = () => {
    if (!category) return;
    if (category.count && !moveTo) { setDelMsg(`Choose where its ${category.count} products should go.`); return; }
    if (!confirm(category.count ? `Move ${category.count} products and delete “${category.name}”?` : `Delete “${category.name}”?`)) return;
    startDelete(async () => {
      const r = await deleteCategory(category.id, moveTo || undefined);
      if (r?.error) setDelMsg(r.error);
      else router.push("/admin/categories?deleted=1");
    });
  };
  return (
    <form id="category-form" onSubmit={submit} className="scroll-mt-24 rounded-[16px] border border-line bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">{category ? `Edit “${category.name}”` : "Add category"}</h2>
        {category && <Link href="/admin/categories" className="text-[12px] font-semibold text-orange-deep">+ New instead</Link>}
      </div>
      {category && <input type="hidden" name="id" value={category.id} />}
      <input type="hidden" name="tint" value={tint} />
      <input type="hidden" name="removeImage" value={removeImage ? "1" : ""} />
      <label className="label" htmlFor="cf-name">Name</label>
      <input id="cf-name" name="name" required defaultValue={category?.name} placeholder="e.g. Ice cream" className="field" />
      <label className="label mt-4" htmlFor="cf-desc">Short description</label>
      <input id="cf-desc" name="description" defaultValue={category?.description} placeholder="Shown on the category page" className="field" />
      <label className="label mt-4" htmlFor="cf-descar">Short description in Arabic (optional)</label>
      <input id="cf-descar" name="descriptionAr" dir="rtl" lang="ar" defaultValue={category?.descriptionAr} className="field" />
      <p className="label mt-4">Tile colour</p>
      <div className="flex gap-2">
        {TINTS.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => setTint(c)} className={`h-8 w-8 rounded-lg border-2 ${tint === c ? "border-ink" : "border-transparent"}`} style={{ background: c }} />)}
      </div>
      <label className="mt-4 grid cursor-pointer place-items-center rounded-xl border-2 border-dashed border-orange/40 py-6 text-center" style={{ background: preview ? tint : "#FFF8F3" }}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-20 object-contain" />
        ) : (
          <span><ImageUp size={20} className="mx-auto text-orange" /><b className="mt-1 block text-[13px]">Upload category image</b><span className="text-[11px] text-muted">Shown on the homepage tile</span></span>
        )}
        <input ref={fileRef} type="file" name="image" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPreview(URL.createObjectURL(f)); setRemoveImage(false); } }} />
      </label>
      {preview && (
        <button type="button" onClick={() => { setPreview(null); setRemoveImage(true); if (fileRef.current) fileRef.current.value = ""; }} className="mt-1.5 text-[12px] font-semibold text-muted underline">
          Remove image
        </button>
      )}
      <label className="mt-4 flex items-center justify-between text-[13px]">Show in store menu <input type="checkbox" name="showInMenu" defaultChecked={category?.showInMenu ?? true} className="h-[18px] w-[18px] accent-orange" /></label>
      {imgErr && <p className="mt-3 text-[13px] text-danger">{imgErr}</p>}
      {state?.error && <p className="mt-3 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-3 text-[13px] text-success">{state.ok}</p>}
      {delMsg && <p className="mt-3 text-[13px] text-danger">{delMsg}</p>}
      <button disabled={pending} className="btn btn-primary mt-4 w-full !rounded-xl">{pending ? "Saving…" : category ? "Save category" : "Create category"}</button>
      {category && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-[13px] font-bold">Delete this category</p>
          {category.count > 0 ? (
            <>
              <label className="label mt-2" htmlFor="cf-move">Its {category.count} products will be moved to</label>
              <select id="cf-move" value={moveTo} onChange={(e) => { setMoveTo(e.target.value); setDelMsg(""); }} className="field">
                <option value="">Choose a category…</option>
                {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </>
          ) : <p className="mt-1 text-[12px] text-muted">It has no products.</p>}
          <button type="button" disabled={deleting} onClick={remove} className="btn mt-3 w-full !rounded-xl border border-danger/40 bg-white text-danger hover:bg-danger-soft">
            {deleting ? "Deleting…" : category.count > 0 ? "Move products and delete" : "Delete category"}
          </button>
        </div>
      )}
    </form>
  );
}
