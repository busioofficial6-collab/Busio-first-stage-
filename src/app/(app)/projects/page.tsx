import Link from "next/link";
import { FolderKanban } from "lucide-react";
import Empty from "@/components/empty";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { createProject } from "@/lib/actions";
import { FolderKanban } from "lucide-react";
import Empty from "@/components/empty";
import { ui, Flash, STATUS } from "@/components/ui";

export const metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const canManage = can(membership.role as Role, "project.manage");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
        <p className="text-sm text-mut">What {membership.company.name} is building, who leads it and how far along it is.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      {canManage && (
        <form action={createProject} className={ui.card}>
          <div className={ui.ey}>New project</div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <input name="name" required placeholder="Project name" className={ui.input} />
            <input name="objective" placeholder="Objective and expected outcome" className={ui.input} />
            <input name="description" placeholder="Short description" className={`${ui.input} md:col-span-2`} />
            <select name="manager" className={ui.input}>
              <option value="">Project manager (choose later)</option>
              {ws.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <input name="due" type="date" aria-label="Deadline" className={ui.input} />
          </div>
          <button className={`${ui.pri} mt-3`}>Create project</button>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {ws.projects.map((p: any) => {
          const ts = ws.tasks.filter((t: any) => t.project_id === p.id);
          const done = ts.filter((t: any) => t.status === "done").length;
          const pct = ts.length ? Math.round((done / ts.length) * 100) : 0;
          return (
            <Link key={p.id} href={`/projects/${p.id}`} className={`${ui.card} block hover:border-ac`}>
              <div className="flex items-start justify-between gap-2">
                <b>{p.name}</b>
                <span className={ui.tag}>{STATUS[p.status]}</span>
              </div>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm text-mut">{p.description || p.objective || "No description yet."}</p>
              <div className="mt-3 h-1.5 rounded bg-line"><div className="h-full rounded bg-ac" style={{ width: `${pct}%` }} /></div>
              <div className="mt-2 flex justify-between text-xs text-mut">
                <span>{ws.memberName(p.manager_id)}</span>
                <span>{done}/{ts.length} tasks{p.due_date ? ` · due ${p.due_date}` : ""}</span>
              </div>
            </Link>
          );
        })}
        {!ws.projects.length && <Empty icon={FolderKanban} title="No projects yet" text={canManage ? "Create your first project above to start tracking work." : "A manager can create the first project."} />}
      </div>
    </div>
  );
}
