"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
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
        <button type="button" aria-label="Move up" disabled={pending || index === 0} onClick={() => start(() => moveCategory(id, -1))} className="text-muted hover:text-ink disabled:opacity-30"><ChevronUp size={14} /></button>
        <button type="button" aria-label="Move down" disabled={pending || last} onClick={() => start(() => moveCategory(id, 1))} className="text-muted hover:text-ink disabled:opacity-30"><ChevronDown size={14} /></button>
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

type Cat = { id: string; name: string; description: string; tint: string; image: string | null; showInMenu: boolean; count: number };

export function CategoryForm({ category }: { category?: Cat }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  const [imgErr, setImgErr] = useState("");
  const [tint, setTint] = useState(category?.tint ?? TINTS[0]);
  const [preview, setPreview] = useState<string | null>(category?.image ?? null);
  const [delMsg, setDelMsg] = useState("");
  const router = useRouter();
  return (
    <form action={async (fd) => { setImgErr(""); try { const small = await shrinkFormImages(fd); startTransition(() => action(small)); } catch (e) { setImgErr(e instanceof Error ? e.message : "This photo can't be read."); } }} className="rounded-[16px] border border-line bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">{category ? `Edit “${category.name}”` : "Add category"}</h2>
        {category && <Link href="/admin/categories" className="text-[12px] font-semibold text-orange-deep">+ New instead</Link>}
      </div>
      {category && <input type="hidden" name="id" value={category.id} />}
      <input type="hidden" name="tint" value={tint} />
      <label className="label" htmlFor="cf-name">Name</label>
      <input id="cf-name" name="name" required defaultValue={category?.name} placeholder="e.g. Ice cream" className="field" />
      <label className="label mt-4" htmlFor="cf-desc">Short description</label>
      <input id="cf-desc" name="description" defaultValue={category?.description} placeholder="Shown on the category page" className="field" />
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
        <input type="file" name="image" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
      </label>
      <label className="mt-4 flex items-center justify-between text-[13px]">Show in store menu <input type="checkbox" name="showInMenu" defaultChecked={category?.showInMenu ?? true} className="h-[18px] w-[18px] accent-orange" /></label>
      {imgErr && <p className="mt-3 text-[13px] text-danger">{imgErr}</p>}
      {state?.error && <p className="mt-3 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-3 text-[13px] text-success">{state.ok}</p>}
      {delMsg && <p className="mt-3 text-[13px] text-danger">{delMsg}</p>}
      <button disabled={pending} className="btn btn-primary mt-4 w-full !rounded-xl">{pending ? "Saving…" : category ? "Save category" : "Create category"}</button>
      {category && (
        <button
          type="button"
          onClick={async () => {
            if (!confirm(`Delete “${category.name}”?`)) return;
            const r = await deleteCategory(category.id);
            if (r?.error) setDelMsg(r.error);
            else router.push("/admin/categories");
          }}
          className="mt-2 w-full py-2 text-[12px] font-semibold text-danger"
        >
          Delete category
        </button>
      )}
    </form>
  );
}
