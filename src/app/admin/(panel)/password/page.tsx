import { requireStaff } from "@/lib/admin";
import { PageHead } from "@/components/admin/ui";
import { EmailForm, PasswordForm } from "@/components/store/AccountForms";

export const metadata = { title: "Your login" };

export default async function AdminPasswordPage() {
  const me = await requireStaff(["OWNER", "MANAGER", "COURIER"]);
  return (
    <>
      <PageHead title="Your login" sub="The email and password you use to sign in to the admin" />
      <section className="max-w-[460px] rounded-[16px] border border-line bg-white p-5">
        <p className="text-[12px] text-muted">Signed in as</p>
        <p className="mb-4 font-bold break-all">{me.email}</p>
        <h2 className="mb-3 text-[15px] font-bold">Change email</h2>
        <EmailForm email={me.email} />
        <hr className="my-5 border-line" />
        <h2 className="mb-3 text-[15px] font-bold">Change password</h2>
        <PasswordForm />
        <p className="mt-3 text-[12px] text-muted">At least 8 characters. Other phones and computers signed in with this login are signed out.</p>
      </section>
    </>
  );
}
