import Link from "next/link";
import { getSettings } from "@/lib/store";
import { LegalPage, type LegalSection } from "@/components/store/LegalPage";
import { getLocale, getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Terms & Conditions") };
}

export default async function TermsPage() {
  const [s, locale] = await Promise.all([getSettings(), getLocale()]);
  const name = s.storeName || "Maallzon";
  const mail = <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a>;
  if (locale.lang === "ar") return <LegalPage title="الشروط والأحكام" updated="12 ديسمبر 2026" intro={arIntro(name)} sections={arSections(name, s.currency || "AED", mail)} />;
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

const contact = <Link href="/about#contact" className="text-orange-deep underline">نموذج التواصل</Link>;

function arIntro(name: string) {
  return <p>تسري هذه الشروط على كل طلب يتم عبر موقع {name}. يُرجى قراءتها قبل الطلب. بتقديمك الطلب فإنك توافق على هذه الشروط وعلى <Link href="/privacy" className="text-orange-deep underline">سياسة الخصوصية</Link> الخاصة بنا.</p>;
}

function arSections(name: string, currency: string, mail: React.ReactNode): LegalSection[] {
  return [
    {
      id: "export", title: "منتجات للتصدير",
      body: <>
        <p>جميع المنتجات التي يبيعها {name} مخصصة للتصدير وتُورَّد لأغراض التصدير فقط. وهي غير معروضة للبيع بالتجزئة أو للاستهلاك في الدولة التي تُشحن منها.</p>
        <ul>
          <li>بتقديمك الطلب، تؤكد أنك تشتري البضائع بغرض التصدير.</li>
          <li>تتحمل أنت مسؤولية التخليص الجمركي وتصاريح الاستيراد والرسوم الجمركية والضرائب وأي رسوم أخرى في بلد الوجهة.</li>
          <li>تتحمل أنت مسؤولية التأكد من أن المنتجات وملصقاتها ومكوناتها مسموح بها في بلد الوجهة.</li>
          <li>قد نطلب مستندات التصدير أو تفاصيل الوجهة قبل تسليم الطلب، ويحق لنا رفض أو إلغاء أي طلب لا يستوفي متطلبات التصدير.</li>
        </ul>
      </>,
    },
    {
      id: "orders", title: "تقديم الطلب",
      body: <>
        <p>عند تقديم الطلب فإنك تقدّم عرضًا لشراء المنتجات الموجودة في سلتك. نؤكد كل طلب هاتفيًا قبل التوصيل، ويُبرم العقد عند تأكيدنا لطلبك.</p>
        <p>يحق لنا رفض أو إلغاء الطلب، على سبيل المثال إذا نفد المنتج من المخزون، أو ظهر السعر بشكل خاطئ، أو كانت البيانات المقدمة غير مكتملة. وإذا كنت قد دفعت مسبقًا، نعيد إليك المبلغ كاملًا.</p>
      </>,
    },
    {
      id: "prices", title: "الأسعار والدفع",
      body: <>
        <p>تُعرض الأسعار بعملة {currency} وتشمل سعر المنتج فقط. تظهر رسوم التوصيل عند إتمام الطلب قبل تأكيده.</p>
        <p>يمكنك الدفع نقدًا عند الاستلام أو بالبطاقة عند الاستلام حيثما كان ذلك متاحًا. لأكواد الخصم شروطها الخاصة (التواريخ، والحد الأدنى للطلب، وعدد مرات الاستخدام)، ولا يمكن استبدالها نقدًا.</p>
      </>,
    },
    {
      id: "delivery", title: "التوصيل والتسليم",
      body: <>
        <p>نوصل الطلبات إلى الإمارة والعنوان اللذين تحددهما عند إتمام الطلب، حيث تُسلَّم البضائع إليك أو إلى وكيل التصدير الخاص بك. مواعيد التوصيل تقديرية.</p>
        <p>بمجرد تسليم البضائع تنتقل إليك المخاطر، بما في ذلك أثناء النقل اللاحق والتصدير. يُرجى فحص الطلب عند الاستلام وإبلاغ المندوب فورًا بأي تلف.</p>
      </>,
    },
    {
      id: "returns", title: "الإرجاع والبضائع التالفة",
      body: <>
        <p>يمكن إرجاع المنتجات غير المفتوحة في عبوتها الأصلية خلال 14 يومًا من التوصيل، بشرط ألا تكون قد صُدِّرت بعد. لا يمكن إرجاع البضائع التي غادرت الدولة.</p>
        <p>إذا وصل منتج تالفًا أو غير صحيح، تواصل معنا خلال 48 ساعة مع رقم الطلب وصورة، وسنستبدله أو نعيد إليك المبلغ.</p>
      </>,
    },
    {
      id: "products", title: "معلومات المنتجات",
      body: <p>نحرص على أن تكون صور المنتجات وأوصافها ومكوناتها صحيحة، لكن العبوات قد تتغير. اقرأ الملصق دائمًا قبل الاستخدام. لا يُنصح بمشروبات الطاقة للأطفال أو الحوامل أو المرضعات أو الأشخاص الحساسين للكافيين.</p>,
    },
    {
      id: "accounts", title: "حسابك",
      body: <p>حافظ على سرية كلمة المرور. أنت مسؤول عن الطلبات المقدمة من حسابك. يحق لنا إغلاق الحسابات المستخدمة في الاحتيال أو إساءة الاستخدام.</p>,
    },
    {
      id: "liability", title: "المسؤولية",
      body: <p>نحن مسؤولون عن توصيل المنتجات التي طلبتها كما هي موصوفة. ولسنا مسؤولين عن الخسائر التي تنشأ بعد التسليم، بما في ذلك قرارات الجمارك أو التأخير أو الغرامات أو المصادرة في بلد الوجهة، ولا عن الخسائر غير المباشرة. لا يوجد في هذه الشروط ما يحد من الحقوق التي لا يجوز تقييدها قانونًا.</p>,
    },
    {
      id: "law", title: "القانون الحاكم",
      body: <p>تخضع هذه الشروط لقوانين دولة الإمارات العربية المتحدة. ويُحال أي نزاع إلى المحاكم المختصة في دولة الإمارات.</p>,
    },
    {
      id: "changes", title: "التعديلات والتواصل",
      body: <p>قد نقوم بتحديث هذه الشروط. وتسري على كل طلب النسخة المعروضة في تاريخ تقديمه. لديك أسئلة؟ راسلنا على {mail} أو استخدم {contact}.</p>,
    },
  ];
}
