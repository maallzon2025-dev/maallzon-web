import Link from "next/link";
import { getSettings } from "@/lib/store";
import { LegalPage } from "@/components/store/LegalPage";

export const metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const s = await getSettings();
  const name = s.storeName || "Maallzon";
  const mail = <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a>;
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="12 December 2026"
      intro={<p>These terms apply to every order placed on the {name} website. Please read them before you order. By placing an order you accept these terms and our <Link href="/privacy" className="text-orange-deep underline">Privacy Policy</Link>.</p>}
      sections={[
        {
          id: "export", title: "Products for export",
          body: <>
            <p>All products sold by {name} are intended for export and are supplied for export purposes only. They are not offered for retail sale or consumption in the country from which they are shipped.</p>
            <ul>
              <li>By ordering, you confirm that you are buying the goods for export.</li>
              <li>You are responsible for the customs clearance, import permits, duties, taxes and any other charges in the destination country.</li>
              <li>You are responsible for making sure the products, their labels and ingredients are allowed in the destination country.</li>
              <li>We may ask for export documents or details of the destination before we hand over an order, and we may refuse or cancel an order that does not meet export requirements.</li>
            </ul>
          </>,
        },
        {
          id: "orders", title: "Placing an order",
          body: <>
            <p>When you place an order you make an offer to buy the products in your cart. We confirm every order by phone before delivery. The contract is made when we confirm your order.</p>
            <p>We may decline or cancel an order, for example if a product is out of stock, a price was shown wrongly, or the details given are incomplete. If you have already paid, we refund you in full.</p>
          </>,
        },
        {
          id: "prices", title: "Prices and payment",
          body: <>
            <p>Prices are shown in {s.currency || "AED"} and include the product price only. The delivery fee is shown at checkout before you order.</p>
            <p>You can pay cash on delivery or by card on delivery where offered. Promo codes have their own conditions (dates, minimum order, number of uses) and cannot be exchanged for cash.</p>
          </>,
        },
        {
          id: "delivery", title: "Delivery and hand-over",
          body: <>
            <p>We deliver to the emirate and address you give at checkout, where the goods are handed over to you or your export agent. Delivery times are estimates.</p>
            <p>Once the goods are handed over, the risk passes to you, including during further transport and export. Please check the order on delivery and tell the courier straight away about any damage.</p>
          </>,
        },
        {
          id: "returns", title: "Returns and damaged goods",
          body: <>
            <p>Unopened products in their original packaging can be returned within 14 days of delivery, as long as they have not yet been exported. Goods that have left the country cannot be returned.</p>
            <p>If a product arrives damaged or wrong, contact us within 48 hours with your order number and a photo, and we will replace it or refund you.</p>
          </>,
        },
        {
          id: "products", title: "Product information",
          body: <p>We take care that product photos, descriptions and ingredients are correct, but packaging can change. Always read the label before use. Energy drinks are not recommended for children, pregnant or breastfeeding women, or people sensitive to caffeine.</p>,
        },
        {
          id: "accounts", title: "Your account",
          body: <p>Keep your password private. You are responsible for orders placed from your account. We may close accounts that are used for fraud or misuse.</p>,
        },
        {
          id: "liability", title: "Liability",
          body: <p>We are responsible for delivering the products you ordered as described. We are not liable for losses that arise after hand-over, including customs decisions, delays, fines or seizures in the destination country, or for indirect losses. Nothing in these terms limits rights that cannot be limited by law.</p>,
        },
        {
          id: "law", title: "Governing law",
          body: <p>These terms are governed by the laws of the United Arab Emirates. Any dispute will be handled by the competent courts of the UAE.</p>,
        },
        {
          id: "changes", title: "Changes and contact",
          body: <p>We may update these terms. The version shown on the date of your order applies to that order. Questions? Write to us at {mail} or use the <Link href="/about#contact" className="text-orange-deep underline">contact form</Link>.</p>,
        },
      ]}
    />
  );
}
