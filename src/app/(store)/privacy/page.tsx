import Link from "next/link";
import { getSettings } from "@/lib/store";
import { LegalPage } from "@/components/store/LegalPage";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const s = await getSettings();
  const name = s.storeName || "Maallzon";
  const mail = <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a>;
  return (
    <LegalPage
      title="Privacy Policy"
      updated="12 December 2026"
      intro={<p>This policy explains what personal data {name} collects, why, and what your rights are. It applies to the website and to every order. See also our <Link href="/terms" className="text-orange-deep underline">Terms &amp; Conditions</Link>.</p>}
      sections={[
        {
          id: "collect", title: "What we collect",
          body: <ul>
            <li><b>Order details:</b> your name, phone number, emirate and delivery address, the products you order and how you pay.</li>
            <li><b>Account details</b> (if you create an account): your email, a securely hashed password, saved addresses and favourites.</li>
            <li><b>Messages</b> you send us through the contact or product-request forms.</li>
            <li><b>Technical data:</b> cookies needed for your cart, sign-in and security, and your IP address to protect against abuse.</li>
          </ul>,
        },
        {
          id: "use", title: "How we use it",
          body: <ul>
            <li>To confirm, prepare and deliver your orders, and to contact you about them.</li>
            <li>To prepare the export of your goods, including invoices and other export documents.</li>
            <li>To run your account, keep it secure and prevent fraud.</li>
            <li>To send offers, only if you have agreed. You can opt out at any time.</li>
          </ul>,
        },
        {
          id: "export", title: "Export and sharing your data",
          body: <>
            <p>Because all our products are sold for export, the details needed for shipping and customs (such as your name, phone number, address and the goods ordered) may be shared with couriers, freight forwarders, export agents and customs authorities. This can include parties in the destination country.</p>
            <p>We share only what is needed for this purpose. We never sell your personal data.</p>
          </>,
        },
        {
          id: "cookies", title: "Cookies",
          body: <p>We use only the cookies the shop needs to work: your cart, your promo code, guest favourites and your sign-in session. We do not use advertising cookies.</p>,
        },
        {
          id: "keep", title: "How long we keep data",
          body: <p>We keep order records for as long as required for accounting, tax and export rules. Account data is kept while your account is open. Messages are deleted when they are no longer needed.</p>,
        },
        {
          id: "security", title: "Security",
          body: <p>Passwords are stored as secure hashes, the site uses encrypted connections, and only authorised staff can see orders in the admin panel.</p>,
        },
        {
          id: "rights", title: "Your rights",
          body: <p>You can ask to see, correct or delete your personal data, or to stop receiving offers. Some data must be kept for legal, tax or export reasons. Write to us at {mail}.</p>,
        },
        {
          id: "changes", title: "Changes and contact",
          body: <p>We may update this policy and will show the date of the last change at the top of this page. Questions? Contact us at {mail} or through the <Link href="/about#contact" className="text-orange-deep underline">contact form</Link>.</p>,
        },
      ]}
    />
  );
}
