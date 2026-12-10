"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import type { FormState } from "./site";

const schema = z.object({
  productId: z.string().min(1),
  name: z.string().trim().min(1, "Please enter your name").max(60),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(3, "Please write a few words").max(2000),
});

export async function addReview(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  const parsed = schema.safeParse({ ...Object.fromEntries(form), name: user?.name ?? form.get("name") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const product = await db.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product) return { ok: false, message: "Product not found." };
  await db.review.create({ data: { ...parsed.data, userId: user?.id } });
  const agg = await db.review.aggregate({ where: { productId: product.id, approved: true }, _avg: { rating: true } });
  if (agg._avg.rating) await db.product.update({ where: { id: product.id }, data: { rating: Math.round(agg._avg.rating * 10) / 10 } });
  revalidatePath(`/product/${product.slug}`);
  return { ok: true, message: "Thanks for your review!" };
}
