"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { bulkProducts, moveProducts } from "@/app/actions/admin-catalog";
import { money } from "@/lib/format";
import { StatusPill } from "./StatusPill";
import { Pager, th, td } from "./ui";

type Row = { id: string; name: string; sku: string; image: string; tint: string; category: string; price: number; onSale: boolean; stock: number; low: boolean; status: string };

export function ProductTable({ rows, page, pages, total, pageHrefs, categories }: { rows: Row[]; page: number; pages: number; total: number; pageHrefs: string[]; categories: { id: string; name: string }[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const all = rows.length > 0 && sel.length === rows.length;
  const run = (a: "draft" | "activate" | "delete") => {
    if (a === "delete" && !confirm(`Delete ${sel.length} products? Products with past orders are hidden instead.`)) return;
    start(async () => { await bulkProducts(sel, a); setSel([]); });
  };
  const setStock = () => {
    const v = prompt(`New stock for ${sel.length === 1 ? "this product" : `these ${sel.length} products`} (pieces you really have):`)?.trim();
    if (!v) return;
    if (!/^\d{1,6}$/.test(v)) { alert("Enter a whole number, 0 or more."); return; }
    start(async () => { await bulkProducts(sel, "stock", Number(v)); setSel([]); });
  };
  const move = (categoryId: string) => {
    const to = categories.find((c) => c.id === categoryId);
    if (!to || !confirm(`Move ${sel.length} products to ${to.name}?`)) return;
    start(async () => { await moveProducts(sel, categoryId); setSel([]); });
  };
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white">
      {sel.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-peach px-4 py-2.5 text-[12px]">
          <b className="mr-2">{sel.length} selected</b>
          <button disabled={pending} onClick={setStock} className="btn btn-ghost btn-sm !rounded-lg !py-1.5">Set stock</button>
          <button disabled={pending} onClick={() => run("draft")} className="btn btn-ghost btn-sm !rounded-lg !py-1.5">Set as draft</button>
          <button disabled={pending} onClick={() => run("activate")} className="btn btn-ghost btn-sm !rounded-lg !py-1.5">Activate</button>
          <select
            aria-label="Move to category" disabled={pending} value=""
            onChange={(e) => move(e.target.value)}
            className="h-8 rounded-lg border border-line bg-white px-2 text-[12px] font-semibold"
          >
            <option value="">Move to category…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button disabled={pending} onClick={() => run("delete")} className="btn btn-sm !rounded-lg border border-danger/40 bg-white !py-1.5 text-danger">Delete</button>
        </div>
      )}
      <div className="overflow-x-auto px-4">
        <label className="flex items-center gap-3 border-b border-line py-3 text-[12px] text-muted sm:hidden"><input type="checkbox" checked={all} onChange={() => setSel(all ? [] : rows.map((r) => r.id))} className="h-5 w-5" /> Select all</label>
        <table className="stack w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-line">
              <th className={`${th} w-8`}><input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSel(all ? [] : rows.map((r) => r.id))} className="h-4 w-4" /></th>
              <th className={th}>Product</th><th className={th}>Category</th><th className={`${th} !text-right`}>Price</th><th className={`${th} !text-right`}>Stock</th><th className={`${th} pl-6`}>Status</th><th className={`${th} !text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const on = sel.includes(r.id);
              return (
                <tr key={r.id} className={`border-b border-line last:border-0 ${on ? "bg-[#FFF8F3]" : ""}`}>
                  <td className={td}><input type="checkbox" aria-label={`Select ${r.name}`} checked={on} onChange={() => setSel(on ? sel.filter((x) => x !== r.id) : [...sel, r.id])} className="h-4 w-4" /></td>
                  <td className={`${td} max-sm:w-[calc(100%-32px)]`}>
                    <Link href={`/admin/products/${r.id}`} className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-white"><Image src={r.image} alt="" width={36} height={36} className="h-8 w-auto object-contain" /></span>
                      <span><b className="block">{r.name}</b><span className="text-[11px] text-muted">SKU {r.sku}{r.onSale ? " · On sale" : ""}</span></span>
                    </Link>
                  </td>
                  <td className={`${td} max-sm:!hidden`}>{r.category}</td>
                  <td className={`${td} text-right font-semibold max-sm:ms-7`}>{money(r.price)}</td>
                  <td className={`${td} text-right ${r.stock <= 0 ? "font-bold text-danger" : r.low ? "font-bold text-danger" : ""}`}><span className="sm:hidden">Stock </span>{r.stock}{r.low && r.stock > 0 ? " · Low" : ""}</td>
                  <td className={`${td} pl-6`}><StatusPill status={r.stock <= 0 && r.status === "ACTIVE" ? "OUT" : r.status} /></td>
                  <td className={`${td} text-right max-sm:ms-auto`}><Link href={`/admin/products/${r.id}`} className="font-semibold text-orange-deep">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="py-10 text-center text-[13px] text-muted">No products found.</p>}
      </div>
      <div className="px-4 pb-4">
        <Pager page={page} pages={pages} total={total} shown={total ? `${(page - 1) * 10 + 1}–${Math.min(total, page * 10)}` : "0"} href={(n) => pageHrefs[n - 1] ?? "#"} />
      </div>
    </div>
  );
}
