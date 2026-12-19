"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { MessageCircle, Printer, Trash2, Undo2 } from "lucide-react";
import { advanceOrder, assignCourier, bulkConfirm, cancelOrder, deleteOrder, logWhatsAppUpdate, markPaid, markRefunded, saveNote, undoStep } from "@/app/actions/admin-orders";

const NEXT_LABEL: Record<string, string> = {
  PLACED: "Confirm order",
  CONFIRMED: "Start packing",
  PACKING: "Mark as on the way",
  ON_THE_WAY: "Mark as delivered",
};

export function ConfirmButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => bulkConfirm([id]))} className="font-semibold text-orange-deep disabled:opacity-50">
      {pending ? "…" : "Confirm"}
    </button>
  );
}

export function ConfirmBig({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => bulkConfirm([id]))} className="btn btn-primary btn-sm !rounded-lg">
      {pending ? "Confirming…" : "Confirm order"}
    </button>
  );
}

export function OrderHeaderActions({ id, number, status, canManage }: { id: string; number: number; status: string; canManage: boolean }) {
  const [pending, start] = useTransition();
  const closed = status === "DELIVERED" || status === "CANCELLED";
  return (
    <>
      {canManage && <Link href={`/admin/orders/${number}/invoice?print=1`} target="_blank" className="btn btn-ghost btn-sm !rounded-lg print:!hidden"><Printer size={14} /> Print invoice</Link>}
      {canManage && !closed && (
        <button
          disabled={pending}
          onClick={() => { if (confirm("Cancel this order? Stock will be put back.")) start(() => cancelOrder(id)); }}
          className="btn btn-sm !rounded-lg border border-danger/40 bg-white text-danger print:!hidden"
        >
          Cancel order
        </button>
      )}
      {NEXT_LABEL[status] && (canManage || status === "ON_THE_WAY") && (
        <button disabled={pending} onClick={() => start(() => advanceOrder(id))} className="btn btn-primary btn-sm !rounded-lg print:!hidden">
          {pending ? "Saving…" : NEXT_LABEL[status]}
        </button>
      )}
    </>
  );
}

export function CourierSelect({ id, value, couriers, locked = false }: { id: string; value: string; couriers: { id: string; name: string }[]; /** delivered or cancelled orders keep their courier */ locked?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <select
      disabled={pending || locked}
      defaultValue={value}
      onChange={(e) => start(() => assignCourier(id, e.target.value))}
      className="field !py-2 text-[13px]"
      aria-label="Courier"
    >
      <option value="">Assign a courier...</option>
      {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

export function MarkPaidButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => markPaid(id))} className="btn btn-ghost btn-sm mt-3 w-full !rounded-lg">
      {pending ? "Saving…" : "Mark as paid"}
    </button>
  );
}

export function NoteBox({ id, value }: { id: string; value: string }) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div>
      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved(false); }}
        onBlur={() => text !== value && start(async () => { await saveNote(id, text); setSaved(true); })}
        rows={3}
        aria-label="Internal note"
        placeholder="Only visible to staff"
        className="field text-[13px]"
      />
      <p className="mt-1 h-4 text-[11px] text-muted">{pending ? "Saving…" : saved ? "Saved" : ""}</p>
    </div>
  );
}

/** Next to the status: moves the order back one step after a mis-click (OWNER/MANAGER). */
export function UndoStepButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => { if (confirm("Move this order back one step?")) start(() => undoStep(id)); }}
      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-orange-deep hover:bg-peach disabled:opacity-50 print:hidden"
    >
      <Undo2 size={12} /> {pending ? "Undoing…" : "Undo last step"}
    </button>
  );
}

export function MarkRefundedButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => { if (confirm("Mark this order as refunded? Do this after the money is back with the customer.")) start(() => markRefunded(id)); }} className="btn btn-ghost btn-sm mt-3 w-full !rounded-lg">
      {pending ? "Saving…" : "Mark as refunded"}
    </button>
  );
}

/** Opens WhatsApp with a ready-made status message to the customer and notes it in the activity log. */
export function WhatsAppUpdateButton({ id, href }: { id: string; href: string }) {
  const [, start] = useTransition();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => start(() => logWhatsAppUpdate(id))}
      className="btn btn-ghost btn-sm mt-3 w-full !rounded-lg"
    >
      <MessageCircle size={14} /> Send WhatsApp update
    </a>
  );
}

/** OWNER only, cancelled orders only: removes a test or duplicate order for good. */
export function DeleteOrderButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => { if (confirm(`Delete order ${label} for good? Its items and history are removed too. This cannot be undone.`)) start(() => deleteOrder(id)); }}
      className="mt-1 flex w-full items-center justify-center gap-1.5 py-2 text-[12px] font-semibold text-danger disabled:opacity-50"
    >
      <Trash2 size={13} /> {pending ? "Deleting…" : "Delete order"}
    </button>
  );
}

/** On the invoice page. */
export function PrintNowButton() {
  return <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm !rounded-lg print:!hidden"><Printer size={14} /> Print</button>;
}

/** Opens the print dialog once the invoice has loaded (when opened from "Print invoice"). */
export function AutoPrint() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);
  return null;
}
