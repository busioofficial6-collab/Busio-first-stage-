import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { createTeam, inviteMember, removeMember, revokeInvite, setMember } from "@/lib/actions";
import { origin, initials } from "@/lib/utils";
import { ui, Flash } from "@/components/ui";

export const metadata = { title: "Workforce" };

export default async function People({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership, userId } = await requireMembership();
  const role = membership.role as Role;
  const admin = can(role, "member.change_role");
  const ws = await loadWorkspace(supabase, membership.company.id);
  const base = await origin();
  const inviteRoles = admin ? ["employee", "manager", "admin", "external"] : ["employee"];
  const teamName = (id: string | null) => ws.teams.find((t: any) => t.id === id)?.name;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Workforce</h1>
        <p className="text-sm text-mut">Everyone in {membership.company.name}, their role and their team.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="grid gap-4 lg:grid-cols-2">
        {can(role, "member.invite") && (
          <form action={inviteMember} className={ui.card}>
            <div className={ui.ey}>Invite someone</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input name="email" type="email" required placeholder="name@company.com" className={`${ui.input} min-w-48 flex-1`} />
              <select name="role" className={ui.input}>{inviteRoles.map((r) => <option key={r} className="capitalize">{r}</option>)}</select>
              <select name="team" className={ui.input}>
                <option value="">No team</option>
                {ws.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <button className={ui.pri}>Create invite</button>
            </div>
          </form>
        )}
        {can(role, "team.manage") && (
          <form action={createTeam} className={ui.card}>
            <div className={ui.ey}>Create a team</div>
            <div className="mt-3 flex gap-2">
              <input name="name" required placeholder="Engineering" className={`${ui.input} flex-1`} />
              <button className={ui.pri}>Create team</button>
            </div>
            <p className="mt-2 text-xs text-mut">{ws.teams.length ? `Teams: ${ws.teams.map((t: any) => t.name).join(", ")}` : "No teams yet."}</p>
          </form>
        )}
      </div>

      {ws.invites.length > 0 && (
        <div className={ui.card}>
          <div className={ui.ey}>Pending invitations</div>
          <p className="mt-1 text-xs text-mut">Copy each link and send it on WhatsApp or email. The person must sign in with the invited address.</p>
          <div className="mt-3 space-y-3">
            {ws.invites.map((i: any) => (
              <div key={i.id} className="rounded-lg bg-bg p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <b className="flex-1">{i.email}</b>
                  <span className={`${ui.tag} capitalize`}>{i.role}</span>
                  {admin && (
                    <form action={revokeInvite} data-confirm="Cancel this invitation?"><input type="hidden" name="id" value={i.id} /><button className={ui.danger}>Cancel</button></form>
                  )}
                </div>
                <input readOnly value={`${base}/invite/${i.token}`} aria-label="Invitation link" className={`${ui.input} mt-2 w-full text-xs`} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={ui.card}>
        <div className={ui.ey}>Members ({ws.members.length})</div>
        <div className="mt-2 divide-y divide-line">
          {ws.members.map((m: any) => {
            const editable = admin && m.role !== "owner";
            return (
              <div key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-nav text-xs font-semibold text-white">{initials(m.name)}</span>
                <div className="min-w-36 flex-1">
                  <b className="text-sm">{m.name}{m.userId === userId ? " (you)" : ""}</b>
                  <div className="text-xs capitalize text-mut">{m.role} · {teamName(m.teamId) ?? "No team"}</div>
                </div>
                {editable && (
                  <>
                    <form action={setMember} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={m.id} />
                      <select name="role" defaultValue={m.role} className={ui.input}>
                        {["admin", "manager", "employee", "external"].map((r) => <option key={r}>{r}</option>)}
                      </select>
                      <select name="team" defaultValue={m.teamId ?? ""} className={ui.input}>
                        <option value="">No team</option>
                        {ws.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                      <button className={ui.btn}>Save</button>
                    </form>
                    <form action={removeMember} data-confirm="Remove this person from the company?"><input type="hidden" name="id" value={m.id} /><button className={ui.danger}>Remove</button></form>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
