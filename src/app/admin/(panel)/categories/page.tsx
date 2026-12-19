import Image from "next/image";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { PageHead, th, td } from "@/components/admin/ui";
import { CategoryForm, CategoryRowActions, MenuToggle } from "@/components/admin/CategoryControls";

export const metadata = { title: "Categories" };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ edit?: string; deleted?: string; created?: string }> }) {
  await requireStaff();
  const { edit, deleted, created } = await searchParams;
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } }, products: { take: 1, select: { image: true } } } });
  const editing = edit ? cats.find((c) => c.id === edit) : undefined;
  return (
    <>
      <PageHead title="Categories" sub="Use the arrows to change the order shown in the store menu.">
        <a href="/admin/categories#category-form" className="btn btn-primary btn-sm !rounded-lg">+ Add category</a>
      </PageHead>
      {deleted && <p role="status" className="mb-4 rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">Category deleted.</p>}
      {created && cats.some((c) => c.id === created) && (
        <p role="status" className="mb-4 rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">
          Category “{cats.find((c) => c.id === created)!.name}” created. It is last in the list — use the arrows to move it.
        </p>
      )}
      <div className="grid items-start gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto rounded-[16px] border border-line bg-white px-4">
          <table className="stack w-full min-w-[520px]">
            <thead><tr className="border-b border-line"><th className={`${th} w-16`}>#</th><th className={th}>Category</th><th className={`${th} !text-right`}>Products</th><th className={`${th} !text-center`}>Visible in menu</th><th className={`${th} !text-right`}>Actions</th></tr></thead>
            <tbody>
              {cats.map((c, i) => (
                <tr key={c.id} className={`border-b border-line last:border-0 ${editing?.id === c.id ? "bg-[#FFF8F3]" : ""}`}>
                  <td className={`${td} text-muted`}><CategoryRowActions id={c.id} index={i} last={i === cats.length - 1} /></td>
                  <td className={`${td} max-sm:w-[calc(100%-64px)]`}>
                    <span className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-lg" style={{ background: c.tint }}>
                        {(c.image || c.products[0]?.image) && <Image src={(c.image || c.products[0]?.image)!} alt="" width={36} height={36} className="h-8 w-auto object-contain" />}
                      </span>
                      <b>{c.name}</b>
                    </span>
                  </td>
                  <td className={`${td} text-right max-sm:ms-[52px]`}>{c._count.products}<span className="sm:hidden"> product{c._count.products === 1 ? "" : "s"}</span></td>
                  <td className={`${td} text-center`}><label className="inline-flex items-center gap-2"><MenuToggle id={c.id} on={c.showInMenu} /><span className="sm:hidden">In menu</span></label></td>
                  <td className={`${td} text-right max-sm:ms-auto`}><a href={`/admin/categories?edit=${c.id}#category-form`} className="font-semibold text-orange-deep">Edit</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CategoryForm
          key={editing?.id ?? `new-${created ?? ""}`}
          category={editing && { id: editing.id, name: editing.name, description: editing.description ?? "", descriptionAr: editing.descriptionAr ?? "", tint: editing.tint, image: editing.image, showInMenu: editing.showInMenu, count: editing._count.products }}
          others={cats.filter((c) => c.id !== editing?.id).map((c) => ({ id: c.id, name: c.name }))}
        />
      </div>
    </>
  );
}
