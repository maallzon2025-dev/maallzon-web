"use client";

import { useState, useTransition } from "react";
import { Printer } from "lucide-react";
import { advanceOrder, assignCourier, bulkConfirm, cancelOrder, markPaid, saveNote } from "@/app/actions/admin-orders";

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

export function OrderHeaderActions({ id, status, canManage }: { id: string; status: string; canManage: boolean }) {
  const [pending, start] = useTransition();
  const closed = status === "DELIVERED" || status === "CANCELLED";
  return (
    <>
      <button onClick={() => window.print()} className="btn btn-ghost btn-sm !rounded-lg print:hidden"><Printer size={14} /> Print invoice</button>
      {canManage && !closed && (
        <button
          disabled={pending}
          onClick={() => { if (confirm("Cancel this order? Stock will be put back.")) start(() => cancelOrder(id)); }}
          className="btn btn-sm !rounded-lg border border-danger/40 bg-white text-danger print:hidden"
        >
          Cancel order
        </button>
      )}
      {NEXT_LABEL[status] && (canManage || status === "ON_THE_WAY") && (
        <button disabled={pending} onClick={() => start(() => advanceOrder(id))} className="btn btn-primary btn-sm !rounded-lg print:hidden">
          {pending ? "Saving…" : NEXT_LABEL[status]}
        </button>
      )}
    </>
  );
}

export function CourierSelect({ id, value, couriers }: { id: string; value: string; couriers: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  return (
    <select
      disabled={pending}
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
        placeholder="Only visible to staff"
        className="field text-[13px]"
      />
      <p className="mt-1 h-4 text-[11px] text-muted">{pending ? "Saving…" : saved ? "Saved" : ""}</p>
    </div>
  );
}
