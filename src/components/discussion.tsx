import { postMessage } from "@/lib/actions";
import { ui } from "@/components/ui";
import { ago } from "@/lib/utils";

/** A message thread for the whole company, a team, or a project. */
export default async function Discussion({
  supabase, companyId, scope, scopeId, back, memberName, title,
}: {
  supabase: any; companyId: string; scope: "company" | "team" | "project";
  scopeId: string | null; back: string; memberName: (id: string | null) => string; title: string;
}) {
  let q = supabase.from("messages").select("id, author_id, body, created_at")
    .eq("company_id", companyId).eq("scope", scope).order("created_at", { ascending: true }).limit(100);
  q = scopeId ? q.eq("scope_id", scopeId) : q.is("scope_id", null);
  const { data } = await q;
  const msgs: any[] = data ?? [];

  return (
    <div className={ui.card}>
      <div className={ui.ey}>{title}</div>
      <div className="mt-3 max-h-96 space-y-3 overflow-auto">
        {msgs.map((m) => (
          <div key={m.id} className="rounded-lg bg-bg px-3 py-2 text-sm">
            <div className="flex justify-between gap-2 text-xs text-mut">
              <b className="text-ink">{memberName(m.author_id)}</b><span>{ago(m.created_at)}</span>
            </div>
            <p className="mt-0.5 whitespace-pre-line break-words">{m.body}</p>
          </div>
        ))}
        {!msgs.length && <p className="text-sm text-mut">No messages yet. Start the conversation.</p>}
      </div>
      <form action={postMessage} className="mt-3 flex gap-2">
        <input type="hidden" name="scope" value={scope} />
        <input type="hidden" name="scope_id" value={scopeId ?? ""} />
        <input type="hidden" name="back" value={back} />
        <input name="body" required maxLength={2000} placeholder="Write a message" aria-label="Message" className={`${ui.input} flex-1`} />
        <button className={ui.pri}>Send</button>
      </form>
    </div>
  );
}
