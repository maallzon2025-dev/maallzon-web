"use client";

import { useTransition } from "react";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import { deleteMessage, setMessageHandled } from "@/app/actions/admin-store";

export function MessageActions({ id, handled }: { id: string; handled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" disabled={pending} onClick={() => start(() => setMessageHandled(id, !handled))} className="btn btn-ghost btn-sm !rounded-lg">
        {handled ? <><RotateCcw size={13} /> Mark as new</> : <><Check size={13} /> Mark as done</>}
      </button>
      <button type="button" disabled={pending} aria-label="Delete message" onClick={() => { if (confirm("Delete this message for good?")) start(() => deleteMessage(id)); }} className="p-2 text-muted hover:text-danger"><Trash2 size={15} /></button>
    </>
  );
}
