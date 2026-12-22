import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace, projectSpend } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { addTask, deleteTask, launchProduct, setBudget, setTask, updateProject } from "@/lib/actions";
import Discussion from "@/components/discussion";
import { ui, Flash, STATUS, PROJECT_STATUS, TASK_STATUS, CURRENCIES } from "@/components/ui";

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const ops = await loadOps(supabase, membership.company.id);
  const p = ws.projects.find((x: any) => x.id === id);
  if (!p) notFound();

  const canManage = can(membership.role as Role, "project.manage");
  const ts = ws.tasks.filter((t: any) => t.project_id === id);
  const done = ts.filter((t: any) => t.status === "done").length;
  const pct = ts.length ? Math.round((done / ts.length) * 100) : 0;
  const product = ws.products.find((x: any) => x.project_id === id);
  const opts = ws.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>);

  return (
    <div className="space-y-4">
      <div>
        <Link href="/projects" className="text-sm text-ac">← All projects</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{p.name}</h1>
          <span className={ui.tag}>{STATUS[p.status]}</span>
        </div>
        {p.description && <p className="mt-1 text-sm text-mut">{p.description}</p>}
        {p.objective && <p className="mt-1 text-sm"><b>Objective:</b> {p.objective}</p>}
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className={ui.card}>
          <div className={ui.ey}>Progress</div>
          <div className="mt-1 text-3xl font-semibold">{pct}%</div>
          <div className="mt-2 h-1.5 rounded bg-line"><div className="h-full rounded bg-ac" style={{ width: `${pct}%` }} /></div>
          <div className="mt-2 text-xs text-mut">{done} of {ts.length} tasks done</div>
        </div>

        <form action={updateProject} className={`${ui.card} lg:col-span-2`}>
          <input type="hidden" name="id" value={p.id} />
          <div className={ui.ey}>Details</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select name="status" defaultValue={p.status} disabled={!canManage} className={ui.input}>
              {PROJECT_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
            </select>
            <select name="manager" defaultValue={p.manager_id ?? ""} disabled={!canManage} className={ui.input}>
              <option value="">No manager</option>{opts}
            </select>
            <input name="due" type="date" defaultValue={p.due_date ?? ""} disabled={!canManage} aria-label="Deadline" className={ui.input} />
            {canManage && <button className={ui.btn}>Save</button>}
          </div>
        </form>
      </div>

      {canManage && (
        <form action={setBudget} className={ui.card}>
          <input type="hidden" name="id" value={p.id} />
          <div className={ui.ey}>Budget</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input name="budget" type="number" min="0" step="0.01" defaultValue={p.budget ?? ""} placeholder="Budget" className={`${ui.input} w-36`} />
            <select name="currency" defaultValue={p.budget_currency ?? "USD"} className={ui.input}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            <button className={ui.btn}>Save budget</button>
            {p.budget != null && (() => { const spent = projectSpend(ops, p); return <span className={`text-sm ${spent > Number(p.budget) ? "text-red-500" : "text-mut"}`}>Spent {p.budget_currency} {Math.round(spent).toLocaleString()} of {Number(p.budget).toLocaleString()}{spent > Number(p.budget) ? " · over budget" : ""}</span>; })()}
          </div>
          <p className="mt-2 text-xs text-mut">Spending comes from expenses linked to this project on the Finance page.</p>
        </form>
      )}

      <div className={ui.card}>
        <div className={ui.ey}>Tasks ({ts.length})</div>
        {canManage && (
          <form action={addTask} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="project" value={p.id} />
            <input name="title" required placeholder="New task" className={`${ui.input} min-w-48 flex-1`} />
            <select name="assignee" className={ui.input}><option value="">Unassigned</option>{opts}</select>
            <input name="due" type="date" aria-label="Task deadline" className={ui.input} />
            <button className={ui.pri}>Add task</button>
          </form>
        )}
        <div className="mt-2 divide-y divide-line">
          {ts.map((t: any) => {
            const mine = t.assignee_id === membership.id;
            return (
              <div key={t.id} className="flex flex-wrap items-center gap-2 py-3">
                <form action={setTask} className="flex flex-1 flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="project" value={p.id} />
                  <div className="min-w-40 flex-1 text-sm">
                    <span className={t.status === "done" ? "text-mut line-through" : ""}>{t.title}</span>
                    <div className="text-xs text-mut">{ws.memberName(t.assignee_id)}{t.due_date ? ` · due ${t.due_date}` : ""}</div>
                  </div>
                  <select name="status" defaultValue={t.status} disabled={!canManage && !mine} className={ui.input}>
                    {TASK_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
                  </select>
                  {canManage && <select name="assignee" defaultValue={t.assignee_id ?? ""} className={ui.input}><option value="">Unassigned</option>{opts}</select>}
                  {(canManage || mine) && <button className={ui.btn}>Save</button>}
                </form>
                {canManage && (
                  <form action={deleteTask} data-confirm="Delete this task?">
                    <input type="hidden" name="id" value={t.id} /><input type="hidden" name="project" value={p.id} />
                    <button className={ui.danger}>Delete</button>
                  </form>
                )}
              </div>
            );
          })}
          {!ts.length && <p className="py-3 text-sm text-mut">No tasks yet.</p>}
        </div>
      </div>

      <Discussion supabase={supabase} companyId={membership.company.id} scope="project" scopeId={p.id}
        back={`/projects/${p.id}`} memberName={ws.memberName} title="Project discussion" />

      <div className={ui.card}>
        <div className={ui.ey}>From project to product</div>
        {product ? (
          <p className="mt-2 text-sm">This project is live as <Link href="/products" className="font-medium text-ac">{product.name}</Link>.</p>
        ) : canManage ? (
          <form action={launchProduct} className="mt-2">
            <p className="mb-3 text-sm text-mut">When the work is done, launch it. Busio registers a product linked to this project and marks the project completed.</p>
            <input type="hidden" name="id" value={p.id} />
            <button className={ui.pri}>Complete and launch as product</button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-mut">A manager can launch this project as a product when it’s finished.</p>
        )}
      </div>
    </div>
  );
}
