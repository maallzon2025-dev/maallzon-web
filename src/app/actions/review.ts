"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import type { FormState } from "./site";

const schema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(3, "Please write a few words").max(2000),
});

/** Signed-in shoppers only; one review per shopper and product (posting again updates it). */
export async function addReview(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in to write a review." };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { productId, rating, text } = parsed.data;
  const product = await db.product.findFirst({ where: { id: productId, status: "ACTIVE" }, select: { id: true, slug: true } });
  if (!product) return { ok: false, message: "This product is not available." };
  const name = user.name.trim().slice(0, 60) || "Customer";
  const old = await db.review.findFirst({ where: { productId, userId: user.id }, orderBy: { createdAt: "asc" } });
  // an update keeps the review's approval: a review the shop hid stays hidden
  if (old) await db.review.update({ where: { id: old.id }, data: { rating, text, name } });
  else await db.review.create({ data: { productId, userId: user.id, name, rating, text } });
  await recomputeRating(product.id);
  revalidatePath(`/product/${product.slug}`);
  return { ok: true, message: old ? "Your review was updated." : "Thanks for your review!" };
}

async function recomputeRating(productId: string) {
  const agg = await db.review.aggregate({ where: { productId, approved: true }, _avg: { rating: true } });
  await db.product.update({ where: { id: productId }, data: { rating: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : 0 } });
}
