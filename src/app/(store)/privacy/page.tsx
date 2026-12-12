import Link from "next/link";
import { getSettings } from "@/lib/store";
import { LegalPage, type LegalSection } from "@/components/store/LegalPage";
import { getLocale, getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Privacy Policy") };
}

export default async function PrivacyPage() {
  const [s, locale] = await Promise.all([getSettings(), getLocale()]);
  const name = s.storeName || "Maallzon";
  const mail = <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a>;
  if (locale.lang === "ar") return <LegalPage title="سياسة الخصوصية" updated="12 ديسمبر 2026" intro={arIntro(name)} sections={arSections(mail)} />;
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

function arIntro(name: string) {
  return <p>توضح هذه السياسة البيانات الشخصية التي يجمعها {name}، وسبب جمعها، وما هي حقوقك. وهي تسري على الموقع وعلى كل طلب. اطّلع أيضًا على <Link href="/terms" className="text-orange-deep underline">الشروط والأحكام</Link>.</p>;
}

function arSections(mail: React.ReactNode): LegalSection[] {
  return [
    {
      id: "collect", title: "البيانات التي نجمعها",
      body: <ul>
        <li><b>بيانات الطلب:</b> اسمك ورقم هاتفك والإمارة وعنوان التوصيل والمنتجات التي تطلبها وطريقة الدفع.</li>
        <li><b>بيانات الحساب</b> (إذا أنشأت حسابًا): بريدك الإلكتروني وكلمة مرور مشفّرة بشكل آمن والعناوين المحفوظة والمفضلة.</li>
        <li><b>الرسائل</b> التي ترسلها إلينا عبر نموذج التواصل أو نموذج طلب منتج.</li>
        <li><b>البيانات التقنية:</b> ملفات تعريف الارتباط اللازمة لسلتك وتسجيل الدخول والأمان، وعنوان IP الخاص بك للحماية من إساءة الاستخدام.</li>
      </ul>,
    },
    {
      id: "use", title: "كيف نستخدمها",
      body: <ul>
        <li>لتأكيد طلباتك وتجهيزها وتوصيلها، والتواصل معك بشأنها.</li>
        <li>لتجهيز تصدير بضائعك، بما في ذلك الفواتير ومستندات التصدير الأخرى.</li>
        <li>لإدارة حسابك والحفاظ على أمانه ومنع الاحتيال.</li>
        <li>لإرسال العروض، فقط إذا وافقت على ذلك. ويمكنك إلغاء الاشتراك في أي وقت.</li>
      </ul>,
    },
    {
      id: "export", title: "التصدير ومشاركة بياناتك",
      body: <>
        <p>بما أن جميع منتجاتنا تُباع للتصدير، فقد تتم مشاركة البيانات اللازمة للشحن والجمارك (مثل اسمك ورقم هاتفك وعنوانك والبضائع المطلوبة) مع شركات التوصيل ووكلاء الشحن ووكلاء التصدير والسلطات الجمركية، وقد يشمل ذلك جهات في بلد الوجهة.</p>
        <p>نشارك فقط ما هو ضروري لهذا الغرض. ولا نبيع بياناتك الشخصية أبدًا.</p>
      </>,
    },
    {
      id: "cookies", title: "ملفات تعريف الارتباط",
      body: <p>نستخدم فقط ملفات تعريف الارتباط التي يحتاجها المتجر ليعمل: سلتك، وكود الخصم، ومفضلة الزوار، وجلسة تسجيل الدخول. ولا نستخدم ملفات تعريف الارتباط الإعلانية.</p>,
    },
    {
      id: "keep", title: "مدة الاحتفاظ بالبيانات",
      body: <p>نحتفظ بسجلات الطلبات للمدة التي تتطلبها قواعد المحاسبة والضرائب والتصدير. ونحتفظ ببيانات الحساب ما دام حسابك مفتوحًا. وتُحذف الرسائل عندما لا تعود هناك حاجة إليها.</p>,
    },
    {
      id: "security", title: "الأمان",
      body: <p>تُخزَّن كلمات المرور بصيغة مشفّرة آمنة، ويستخدم الموقع اتصالات مشفّرة، ولا يطّلع على الطلبات في لوحة الإدارة إلا الموظفون المخوّلون.</p>,
    },
    {
      id: "rights", title: "حقوقك",
      body: <p>يمكنك طلب الاطلاع على بياناتك الشخصية أو تصحيحها أو حذفها، أو إيقاف استلام العروض. بعض البيانات يجب الاحتفاظ بها لأسباب قانونية أو ضريبية أو متعلقة بالتصدير. راسلنا على {mail}.</p>,
    },
    {
      id: "changes", title: "التعديلات والتواصل",
      body: <p>قد نقوم بتحديث هذه السياسة، وسنعرض تاريخ آخر تعديل في أعلى هذه الصفحة. لديك أسئلة؟ تواصل معنا على {mail} أو عبر <Link href="/about#contact" className="text-orange-deep underline">نموذج التواصل</Link>.</p>,
    },
  ];
}
