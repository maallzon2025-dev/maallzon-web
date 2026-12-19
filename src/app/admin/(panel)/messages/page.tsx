import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { phoneDisplay, phoneIntl, plural, telHref, waHref } from "@/lib/format";
import { clampPage, PageHead, Pager, when } from "@/components/admin/ui";
import { MessageActions } from "@/components/admin/MessageActions";

export const metadata = { title: "Messages" };
const PER = 20;

/** Contact-form messages and product requests from the store. */
export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const all = sp.show === "all";
  const where = all ? {} : { handled: false };
  const [total, waiting] = await Promise.all([db.contactMessage.count({ where }), db.contactMessage.count({ where: { handled: false } })]);
  const { page, pages } = clampPage(sp.page, total, PER);
  const list = await db.contactMessage.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PER, take: PER });
  const tab = (on: boolean) => `border-b-2 pb-2.5 text-[13px] font-medium ${on ? "border-ink text-ink" : "border-transparent text-muted"}`;
  return (
    <>
      <PageHead title="Messages" sub={`${plural(waiting, "message")} waiting for an answer`} />
      <div className="mb-4 flex gap-5 border-b border-line">
        <Link href="/admin/messages" className={tab(!all)}>New</Link>
        <Link href="/admin/messages?show=all" className={tab(all)}>All</Link>
      </div>
      <div className="space-y-3">
        {list.map((m) => {
          // the contact box takes an email or a phone; older rows may hold "-"
          const contact = m.email.trim() === "-" ? "" : m.email.trim();
          const isMail = contact.includes("@");
          const isPhone = !isMail && phoneIntl(contact).length >= 7;
          return (
            <article key={m.id} className={`rounded-[16px] border bg-white p-5 ${m.handled ? "border-line opacity-75" : "border-orange/40"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px]"><b>{m.name}</b> <span className="text-[12px] text-muted">· {m.topic} · {when(m.createdAt)}</span></p>
                {m.handled && <span className="rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">Done</span>}
              </div>
              <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-[14px]">{m.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                {isMail && <a href={`mailto:${contact}`} className="btn max-w-full btn-ghost btn-sm !rounded-lg"><Mail size={13} className="shrink-0" /> <span className="truncate">{contact}</span></a>}
                {isPhone && <a href={telHref(contact)} className="btn btn-ghost btn-sm !rounded-lg"><Phone size={13} /> {phoneDisplay(contact)}</a>}
                {isPhone && <a href={waHref(contact)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm !rounded-lg"><MessageCircle size={13} /> WhatsApp</a>}
                {!isMail && !isPhone && <span className="text-muted">{contact || "No contact given"}</span>}
                <span className="ml-auto flex items-center gap-1"><MessageActions id={m.id} handled={m.handled} /></span>
              </div>
            </article>
          );
        })}
        {!list.length && <p className="rounded-[16px] border border-dashed border-line bg-white p-8 text-center text-[13px] text-muted">{all ? "No messages yet." : "No new messages."}</p>}
      </div>
      {total > PER && <div className="mt-4"><Pager page={page} pages={pages} total={total} shown={`${(page - 1) * PER + 1}–${Math.min(total, page * PER)}`} href={(n) => `/admin/messages?${all ? "show=all&" : ""}page=${n}`} /></div>}
    </>
  );
}
