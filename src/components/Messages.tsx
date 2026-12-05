import type { Message } from "@/lib/projects";
import { formatDateTime } from "@/lib/format";
import { Linkify } from "./Linkify";

/** Conversation view. `viewerId` decides which bubbles sit on the right. */
export function MessageList({ items, viewerId, emptyText }: { items: Message[]; viewerId: string; emptyText: string }) {
  if (!items.length) return <p className="px-2 py-10 text-center text-sm text-ink/45">{emptyText}</p>;
  return (
    <ol className="space-y-4">
      {items.map((m) => {
        const mine = m.sender_id === viewerId;
        const fromClient = m.sender_role === "client";
        return (
          <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] sm:max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
              <p className="mb-1 px-1 text-xs text-ink/45">
                <span className="font-semibold text-ink/70">{mine ? "You" : m.sender_name}</span>
                {!mine && !fromClient && <span> · MG team</span>} · {formatDateTime(m.created_at)}
                {m.internal && <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Internal</span>}
              </p>
              <div
                className={`rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
                  m.internal
                    ? "bg-amber-50 text-ink ring-1 ring-amber-200"
                    : mine
                      ? "rounded-br-md bg-brand-700 text-white [&_a]:text-white"
                      : "rounded-bl-md bg-slate-100 text-ink"
                }`}
              >
                <Linkify text={m.body} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
