"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

export async function setPriceAlerts(on: boolean) {
  const user = await currentUser();
  if (!user) return;
  await db.user.update({ where: { id: user.id }, data: { priceDropAlerts: !!on } });
  revalidatePath("/favorites");
}
