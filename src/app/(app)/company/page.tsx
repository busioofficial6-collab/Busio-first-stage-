import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { ACTION_LIST, LABELS, MATRIX_ROLES, can, type Role } from "@/lib/roles";
import { updateCompany } from "@/lib/actions";
import { ago } from "@/lib/utils";
import { ui, Flash } from "@/components/ui";

export const metadata = { title: "Company setup" };

export default async function Company({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const co = membership.company;
  const role = membership.role as Role;
  const editable = can(role, "company.edit");
  const ws = await loadWorkspace(supabase, co.id);
  const { data: logs } = can(role, "audit.view")
    ? await supabase.from("audit_logs").select("id, action, created_at").eq("company_id", co.id).order("created_at", { ascending: false }).limit(10)
    : { data: [] as any[] };

  const fields: [string, string, string][] = [["name", "Company name", co.name], ["industry", "Industry", co.industry ?? ""], ["country", "Country", co.country ?? ""], ["tagline", "Tagline", co.tagline ?? ""]];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Company setup</h1>
        <p className="text-sm text-mut">Your company’s identity, roles and permissions.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />
      <div className="grid gap-4 lg:grid-cols-2">
        <form action={updateCompany} className={ui.card}>
          <div className={ui.ey}>Profile</div>
          <div className="mt-3 space-y-3">
            {fields.map(([n, l, v]) => (
              <label key={n} className="block text-xs text-mut">{l}
                <input name={n} defaultValue={v} disabled={!editable} required={n === "name"} className={`${ui.input} mt-1 w-full disabled:opacity-60`} />
              </label>
            ))}
          </div>
          {editable ? <button className={`${ui.pri} mt-4`}>Save changes</button> : <p className="mt-3 text-xs text-mut">Only owners and admins can edit this.</p>}
        </form>

        <div className={ui.card}>
          <div className={ui.ey}>Roles and permissions</div>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[360px] text-center text-xs">
              <thead>
                <tr className="text-mut"><th className="py-2 text-left font-medium">Action</th>{MATRIX_ROLES.map((r) => <th key={r} className="font-medium capitalize">{r}</th>)}</tr>
              </thead>
              <tbody>
                {ACTION_LIST.map((a) => (
                  <tr key={a} className="border-t border-line">
                    <td className="py-2 text-left">{LABELS[a]}</td>
                    {MATRIX_ROLES.map((r) => <td key={r}>{can(r, a) ? "✓" : "–"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={ui.card}>
          <div className={ui.ey}>Setup checklist</div>
          <div className="mt-2 space-y-2">
            {ws.steps.map(([s, ok]) => (
              <div key={s} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2.5 text-sm">
                <span className={`grid h-4 w-4 place-items-center rounded text-[10px] text-white ${ok ? "bg-ok" : "border-2 border-mut"}`}>{ok ? "✓" : ""}</span>
                <span className={ok ? "text-mut line-through" : ""}>{s}</span>
              </div>
            ))}
          </div>
        </div>
        {can(role, "audit.view") && (
          <div className={ui.card}>
            <div className={ui.ey}>Audit log</div>
            <div className="mt-2 space-y-2">
              {(logs ?? []).map((l: any) => (
                <div key={l.id} className="flex justify-between rounded-lg bg-bg px-3 py-2.5 text-sm"><span>{l.action}</span><span className="text-xs text-mut">{ago(l.created_at)}</span></div>
              ))}
              {!logs?.length && <p className="text-sm text-mut">Nothing recorded yet.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
