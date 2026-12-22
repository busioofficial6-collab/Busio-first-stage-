import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import {
  addCandidate, addOnboardingTask, addReview, cancelLeave, createJob, decideLeave, hireCandidate,
  requestLeave, setCandidate, setJob, startOnboarding, toggleOnboarding,
} from "@/lib/actions";
import { ui, Flash, STATUS, LEAVE_TYPE, STAGES } from "@/components/ui";

export const metadata = { title: "HR" };

const TABS = [["leave", "Leave"], ["recruitment", "Recruitment"], ["onboarding", "Onboarding"], ["reviews", "Reviews"]];
const days = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 864e5) + 1;

export default async function HR({ searchParams }: { searchParams: Promise<{ tab?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.some((t) => t[0] === sp.tab) ? (sp.tab as string) : "leave";
  const { supabase, membership } = await requireMembership();
  const role = membership.role as Role;
  if (role === "external") return <div className={`${ui.card} max-w-xl`}><b>HR</b><p className="mt-1 text-sm text-mut">HR is available to company staff.</p></div>;
  const lead = can(role, "hr.manage");
  const cid = membership.company.id as string;
  const ws = await loadWorkspace(supabase, cid);
  const ops = await loadOps(supabase, cid);
  const me = membership.id as string;
  const today = new Date().toISOString().slice(0, 10);
  const people = ws.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>);
  const jobName = (id: string) => ops.jobs.find((j: any) => j.id === id)?.title ?? "Job";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">HR</h1>
        <p className="text-sm text-mut">Leave, hiring, onboarding and reviews.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <Link key={k} href={`/hr?tab=${k}`} className={`rounded-full border px-4 py-1.5 text-sm ${tab === k ? "border-nav bg-nav text-white" : "border-line bg-sf text-mut"}`}>{l}</Link>)}
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      {tab === "leave" && (
        <div className="space-y-4">
          <form action={requestLeave} className={ui.card}>
            <div className={ui.ey}>Request leave</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <select name="type" className={ui.input}>{LEAVE_TYPE.map((t) => <option key={t} value={t}>{STATUS[t]}</option>)}</select>
              <input name="start" type="date" required aria-label="First day" className={ui.input} />
              <input name="end" type="date" required aria-label="Last day" className={ui.input} />
              <input name="reason" placeholder="Reason (optional)" className={`${ui.input} min-w-40 flex-1`} />
              <button className={ui.pri}>Send request</button>
            </div>
          </form>
          <div className={ui.card}>
            <div className={ui.ey}>{lead ? "All leave requests" : "My leave requests"}</div>
            <div className="mt-2 divide-y divide-line">
              {ops.leave.map((l: any) => (
                <div key={l.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <div className="min-w-44 flex-1"><b>{ws.memberName(l.membership_id)}</b>
                    <div className="text-xs text-mut">{STATUS[l.type]} · {l.start_date} to {l.end_date} ({days(l.start_date, l.end_date)} days){l.reason ? ` · ${l.reason}` : ""}</div></div>
                  <span className={ui.tag}>{STATUS[l.status]}</span>
                  {lead && l.status === "pending" && (
                    <>
                      <form action={decideLeave}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="approved" /><button className={ui.btn}>Approve</button></form>
                      <form action={decideLeave} data-confirm="Reject this leave request?"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="rejected" /><button className={ui.danger}>Reject</button></form>
                    </>
                  )}
                  {l.status === "pending" && l.membership_id === me && (
                    <form action={cancelLeave} data-confirm="Cancel this leave request?"><input type="hidden" name="id" value={l.id} /><button className="text-xs text-red-500">Cancel</button></form>
                  )}
                </div>
              ))}
              {!ops.leave.length && <p className="py-2 text-sm text-mut">No leave requests.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "recruitment" && (lead ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <form action={createJob} className={ui.card}>
              <div className={ui.ey}>Open a job</div>
              <div className="mt-3 grid gap-2">
                <input name="title" required placeholder="Job title" className={ui.input} />
                <input name="department" placeholder="Team or department" className={ui.input} />
                <input name="description" placeholder="Short description" className={ui.input} />
                <button className={ui.pri}>Open job</button>
              </div>
            </form>
            <form action={addCandidate} className={ui.card}>
              <div className={ui.ey}>Add a candidate</div>
              <div className="mt-3 grid gap-2">
                <select name="job" required className={ui.input}><option value="">Job</option>{ops.jobs.filter((j: any) => j.status === "open").map((j: any) => <option key={j.id} value={j.id}>{j.title}</option>)}</select>
                <input name="name" required placeholder="Full name" className={ui.input} />
                <input name="email" type="email" placeholder="Email" className={ui.input} />
                <input name="phone" placeholder="Phone" className={ui.input} />
                <button className={ui.pri}>Add candidate</button>
              </div>
            </form>
          </div>
          <div className={ui.card}>
            <div className={ui.ey}>Jobs</div>
            <div className="mt-2 divide-y divide-line">
              {ops.jobs.map((j: any) => (
                <form key={j.id} action={setJob} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <input type="hidden" name="id" value={j.id} />
                  <div className="min-w-40 flex-1"><b>{j.title}</b><div className="text-xs text-mut">{j.department ?? "No team"} · {ops.candidates.filter((c: any) => c.job_id === j.id).length} candidates</div></div>
                  <select name="status" defaultValue={j.status} className={ui.input}><option value="open">Open</option><option value="closed">Closed</option></select>
                  <button className={ui.btn}>Save</button>
                </form>
              ))}
              {!ops.jobs.length && <p className="py-2 text-sm text-mut">No jobs yet.</p>}
            </div>
          </div>
          <div className={ui.card}>
            <div className={ui.ey}>Candidates</div>
            <div className="mt-2 divide-y divide-line">
              {ops.candidates.map((c: any) => (
                <div key={c.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                  <form action={setCandidate} className="flex flex-1 flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <div className="min-w-40 flex-1"><b>{c.name}</b><div className="text-xs text-mut">{jobName(c.job_id)}{c.email ? ` · ${c.email}` : ""}</div></div>
                    <select name="stage" defaultValue={c.stage} className={ui.input}>{STAGES.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
                    <input name="interview" type="date" defaultValue={c.interview_date ?? ""} aria-label="Interview date" className={ui.input} />
                    <input name="notes" defaultValue={c.notes ?? ""} placeholder="Notes" className={`${ui.input} min-w-32`} />
                    <button className={ui.btn}>Save</button>
                  </form>
                  {c.stage !== "hired" && c.stage !== "rejected" && (
                    <form action={hireCandidate}><input type="hidden" name="id" value={c.id} /><button className={ui.pri}>Hire and invite</button></form>
                  )}
                </div>
              ))}
              {!ops.candidates.length && <p className="py-2 text-sm text-mut">No candidates yet.</p>}
            </div>
          </div>
        </div>
      ) : <div className={`${ui.card} max-w-xl text-sm text-mut`}>Recruitment is available to owners, admins and managers.</div>)}

      {tab === "onboarding" && (
        <div className="space-y-4">
          {lead && (
            <form action={startOnboarding} className={`${ui.card} flex flex-wrap items-center gap-2`}>
              <div className={ui.ey}>Start onboarding</div>
              <select name="member" required className={ui.input}><option value="">Choose a person</option>{people}</select>
              <button className={ui.pri}>Start checklist</button>
            </form>
          )}
          {ws.members.filter((m: any) => ops.onboarding.some((t: any) => t.membership_id === m.id)).map((m: any) => {
            const ts = ops.onboarding.filter((t: any) => t.membership_id === m.id);
            const done = ts.filter((t: any) => t.done).length;
            return (
              <div key={m.id} className={ui.card}>
                <div className="flex items-center justify-between"><b>{m.name}</b><span className="text-xs text-mut">{done} of {ts.length} done</span></div>
                <div className="mt-2 h-1.5 rounded bg-line"><div className="h-full rounded bg-ac" style={{ width: `${(done / ts.length) * 100}%` }} /></div>
                <div className="mt-2 space-y-1.5">
                  {ts.map((t: any) => (
                    <form key={t.id} action={toggleOnboarding} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2 text-sm">
                      <input type="hidden" name="id" value={t.id} /><input type="hidden" name="done" value={String(!t.done)} />
                      <span className={`flex-1 ${t.done ? "text-mut line-through" : ""}`}>{t.title}</span>
                      <button className={ui.btn}>{t.done ? "Undo" : "Mark done"}</button>
                    </form>
                  ))}
                </div>
                {lead && (
                  <form action={addOnboardingTask} className="mt-2 flex gap-2">
                    <input type="hidden" name="member" value={m.id} />
                    <input name="title" required placeholder="Add a task" className={`${ui.input} flex-1`} />
                    <button className={ui.btn}>Add</button>
                  </form>
                )}
              </div>
            );
          })}
          {!ops.onboarding.length && <p className="text-sm text-mut">{lead ? "No onboarding checklists yet. Start one for a new hire." : "You have no onboarding tasks."}</p>}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          {lead && (
            <form action={addReview} className={ui.card}>
              <div className={ui.ey}>Write a review</div>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                <select name="member" required className={ui.input}><option value="">Person</option>{people}</select>
                <input name="period" required placeholder="Period (e.g. Q4 2026)" className={ui.input} />
                <select name="rating" defaultValue="3" className={ui.input}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select>
                <input name="strengths" placeholder="Strengths" className={`${ui.input} md:col-span-3`} />
                <input name="improvements" placeholder="Areas to improve" className={`${ui.input} md:col-span-3`} />
                <button className={ui.pri}>Save review</button>
              </div>
            </form>
          )}
          <div className={ui.card}>
            <div className={ui.ey}>{lead ? "All reviews" : "My reviews"}</div>
            <div className="mt-2 divide-y divide-line">
              {ops.reviews.map((r: any) => (
                <div key={r.id} className="py-3 text-sm">
                  <div className="flex justify-between"><b>{ws.memberName(r.membership_id)} · {r.period}</b><span className={ui.tag}>{r.rating} / 5</span></div>
                  {r.strengths && <p className="mt-1"><span className="text-mut">Strengths:</span> {r.strengths}</p>}
                  {r.improvements && <p><span className="text-mut">To improve:</span> {r.improvements}</p>}
                  <p className="text-xs text-mut">Reviewer: {ws.memberName(r.reviewer_id)}</p>
                </div>
              ))}
              {!ops.reviews.length && <p className="py-2 text-sm text-mut">No reviews yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
