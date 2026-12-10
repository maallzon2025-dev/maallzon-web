import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "./session";

export type Role = "OWNER" | "MANAGER" | "COURIER";

/** Use at the top of every admin page and action. Redirects anyone without one of the roles. */
export async function requireStaff(roles: Role[] = ["OWNER", "MANAGER"]) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!roles.includes(user.role as Role)) {
    if (["OWNER", "MANAGER", "COURIER"].includes(user.role)) redirect("/admin/orders");
    redirect("/admin/login");
  }
  return user;
}
