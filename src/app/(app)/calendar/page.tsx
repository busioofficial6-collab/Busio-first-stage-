import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { addEvent, deleteEvent } from "@/lib/actions";
import { dayLabel } from "@/lib/utils";
import { ui, Flash } from "@/components/ui";

export const metadata = { title: "Calendar" };

export default async function Calendar({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership, userId } = await requireMembership();
  const role = membership.role as Role;
  const ws = await loadWorkspace(supabase, membership.company.id);
  const ops = await loadOps(supabase, membership.company.id);
  const manager = can(role, "project.manage");

  type Item = { date: string; time?: string; title: string; kind: string; href?: string; eventId?: string; mine?: boolean };
  const items: Item[] = [
    ...ws.events.map((e: any) => ({ date: e.event_date, time: e.start_time?.slice(0, 5), title: e.title, kind: "Event", eventId: e.id, mine: e.created_by === userId })),
    ...ws.projects.filter((p: any) => p.due_date && p.status !== "completed").map((p: any) => ({ date: p.due_date, title: `Deadline: ${p.name}`, kind: "Project", href: `/projects/${p.id}` })),
    ...ws.tasks.filter((t: any) => t.due_date && t.status !== "done").map((t: any) => ({ date: t.due_date, title: `Task due: ${t.title}`, kind: "Task", href: `/projects/${t.project_id}` })),
    ...ops.leave.filter((l: any) => l.status === "approved").map((l: any) => ({ date: l.start_date, title: `On leave: ${ws.memberName(l.membership_id)} (until ${l.end_date})`, kind: "Leave", href: "/hr?tab=leave" })),
    ...ops.candidates.filter((c: any) => c.interview_date && c.stage === "interview").map((c: any) => ({ date: c.interview_date, title: `Interview: ${c.name}`, kind: "HR", href: "/hr?tab=recruitment" })),
  ];
  const from = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const days = [...new Set(items.filter((i) => i.date >= from).map((i) => i.date))].sort();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
        <p className="text-sm text-mut">Events, project deadlines and task due dates in one timeline.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />
      {role !== "external" && (
        <form action={addEvent} className={ui.card}>
          <div className={ui.ey}>Add an event</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <input name="title" required placeholder="Title" className={`${ui.input} min-w-48 flex-1`} />
            <input name="date" type="date" required aria-label="Date" className={ui.input} />
            <input name="time" type="time" aria-label="Time" className={ui.input} />
            <input name="description" placeholder="Note (optional)" className={`${ui.input} min-w-40 flex-1`} />
            <button className={ui.pri}>Add</button>
          </div>
        </form>
      )}
      <div className="space-y-3">
        {days.map((d) => (
          <div key={d} className={ui.card}>
            <div className="flex items-center gap-2"><b className="text-sm">{dayLabel(d)}</b>{d === today && <span className={ui.tag}>Today</span>}{d < today && <span className="text-xs text-mut">Past</span>}</div>
            <div className="mt-2 space-y-1.5">
              {items.filter((i) => i.date === d).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")).map((i, k) => (
                <div key={k} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2 text-sm">
                  <span className="w-12 text-xs text-mut">{i.time ?? "All day"}</span>
                  <span className="flex-1">{i.href ? <Link href={i.href} className="hover:text-ac">{i.title}</Link> : i.title}</span>
                  <span className={ui.tag}>{i.kind}</span>
                  {i.eventId && (manager || i.mine) && (
                    <form action={deleteEvent}><input type="hidden" name="id" value={i.eventId} /><button className="text-xs text-red-500">Delete</button></form>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        {!days.length && <p className="text-sm text-mut">Nothing scheduled. Add an event, or give a project or task a due date.</p>}
      </div>
    </div>
  );
}
