import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import type { Prisma } from "@/generated/prisma/client";
import { clampPage, PageHead } from "@/components/admin/ui";
import { ParamSelect } from "@/components/admin/RangeSelect";
import { ProductTable } from "@/components/admin/ProductTable";

export const metadata = { title: "Products" };
const PER = 10;

type SP = { q?: string; cat?: string; status?: string; stock?: string; page?: string };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaff();
  const sp = await searchParams;
  const and: Prisma.ProductWhereInput[] = [];
  if (sp.q) and.push({ OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q, mode: "insensitive" } }, { brand: { contains: sp.q, mode: "insensitive" } }] });
  if (sp.cat) and.push({ categoryId: sp.cat });
  if (sp.status) and.push({ status: sp.status });
  if (sp.stock === "out") and.push({ stock: { lte: 0 } });
  if (sp.stock === "in") and.push({ stock: { gt: 0 } });
  if (sp.stock === "low") and.push({ stock: { lte: db.product.fields.lowStockAt } });
  const where = { AND: and };
  const total = await db.product.count({ where });
  const { page, pages } = clampPage(sp.page, total, PER);
  const [products, cats, all] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * PER, take: PER, include: { category: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.product.findMany({ select: { stock: true, lowStockAt: true } }),
  ]);
  const needRestock = all.filter((p) => p.stock <= p.lowStockAt).length;

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/products${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHead title="Products" sub={`${all.length} products · ${needRestock} need restocking`}>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
        <a href="/admin/export/products" className="btn btn-ghost btn-sm !rounded-lg"><Download size={14} /> Export CSV</a>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm !rounded-lg"><Plus size={14} /> Add product</Link>
      </PageHead>
      <div className="mb-4 grid gap-2 rounded-[16px] border border-line bg-white p-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <form action="/admin/products" className="flex h-10 items-center gap-2 rounded-xl border border-line-2 px-3">
          {(["cat", "status", "stock"] as const).map((k) => sp[k] && <input key={k} type="hidden" name={k} value={sp[k]} />)}
          <Search size={15} className="text-muted" />
          <input name="q" aria-label="Search products" defaultValue={sp.q} placeholder="Search by name or SKU" className="flex-1 bg-transparent text-[13px] outline-none" />
        </form>
        <ParamSelect name="cat" label="Category" value={sp.cat ?? ""} options={[["", "All categories"], ...cats.map((c) => [c.id, c.name] as [string, string])]} />
        <ParamSelect name="status" label="Status" value={sp.status ?? ""} options={[["", "All statuses"], ["ACTIVE", "Active"], ["DRAFT", "Draft"], ["HIDDEN", "Hidden"]]} />
        <ParamSelect name="stock" label="Stock" value={sp.stock ?? ""} options={[["", "Any stock"], ["in", "In stock"], ["low", "Low stock"], ["out", "Out of stock"]]} />
      </div>
      <ProductTable
        categories={cats.map((c) => ({ id: c.id, name: c.name }))}
        rows={products.map((p) => ({ id: p.id, name: p.name, sku: p.sku, image: p.image, tint: p.tint, category: p.category.name, price: p.priceCents, onSale: !!p.oldPriceCents, stock: p.stock, low: p.stock <= p.lowStockAt, status: p.status }))}
        page={page}
        pages={pages}
        total={total}
        pageHrefs={Array.from({ length: pages }, (_, i) => qs({ page: String(i + 1) }))}
      />
    </>
  );
}
