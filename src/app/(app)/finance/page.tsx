import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { financeSummary, loadOps, loadWorkspace, monthly, projectSpend } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { addExpense, deleteExpense } from "@/lib/actions";
import { ui, Flash, CURRENCIES, EXPENSE_CATS } from "@/components/ui";

export default async function Finance({ searchParams }: { searchParams: Promise<{ cur?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const role = membership.role as Role;
  if (!can(role, "finance.manage"))
    return <div className={`${ui.card} max-w-xl`}><b>Finance</b><p className="mt-1 text-sm text-mut">Finance is available to owners, admins and managers.</p></div>;

  const cid = membership.company.id as string;
  const ws = await loadWorkspace(supabase, cid);
  const ops = await loadOps(supabase, cid);
  const sum = financeSummary(ws, ops);
  const currencies = Object.keys(sum);
  const cur = sp.cur && currencies.includes(sp.cur) ? sp.cur : currencies[0] ?? "USD";
  const months = monthly(ws, ops, cur);
  const max = Math.max(1, ...months.flatMap((m) => [m.revenue, m.expenses]));
  const f = (n: number) => Math.round(n).toLocaleString();
  const today = new Date().toISOString().slice(0, 10);
  const budgeted = ws.projects.filter((p: any) => p.budget != null);
  const projName = (id: string | null) => ws.projects.find((p: any) => p.id === id)?.name;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Finance</h1>
          <p className="text-sm text-mut">Revenue, expenses and invoices for {membership.company.name}. Basic records, not a full accounting system.</p>
        </div>
        <Link href="/finance/invoices" className={ui.btn + " inline-flex items-center"}>Invoices →</Link>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      <div className={ui.card}>
        <div className={ui.ey}>Overview by currency</div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs text-mut"><th className="py-2 font-medium">Currency</th><th className="font-medium">Revenue</th><th className="font-medium">Expenses</th><th className="font-medium">Net</th><th className="font-medium">Monthly recurring</th><th className="font-medium">Unpaid invoices</th><th className="font-medium">Overdue</th></tr></thead>
            <tbody>
              {currencies.map((c) => { const v = sum[c]; return (
                <tr key={c} className="border-t border-line">
                  <td className="py-2 font-medium">{c}</td><td>{f(v.revenue)}</td><td>{f(v.expenses)}</td>
                  <td className={v.revenue - v.expenses < 0 ? "text-red-500" : "text-ok"}>{f(v.revenue - v.expenses)}</td>
                  <td>{f(v.mrr)}</td><td>{f(v.outstanding)}</td><td className={v.overdue ? "text-red-500" : ""}>{f(v.overdue)}</td>
                </tr>); })}
              {!currencies.length && <tr><td colSpan={7} className="py-3 text-mut">Nothing recorded yet. Add an expense below, record a purchase on a customer, or create an invoice.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={ui.card}>
          <div className="flex items-center justify-between gap-2">
            <div className={ui.ey}>Last 6 months · {cur}</div>
            <div className="flex gap-1">{currencies.map((c) => <Link key={c} href={`/finance?cur=${c}`} className={`rounded-full px-2.5 py-0.5 text-xs ${c === cur ? "bg-ac text-white" : "border border-line"}`}>{c}</Link>)}</div>
          </div>
          <div className="mt-4 flex h-36 items-end gap-3" role="img" aria-label={`Revenue and expenses by month in ${cur}`}>
            {months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-28 w-full items-end justify-center gap-1">
                  <div className="w-1/3 rounded-t bg-ac" style={{ height: `${(m.revenue / max) * 100}%` }} title={`Revenue ${f(m.revenue)}`} />
                  <div className="w-1/3 rounded-t bg-wn" style={{ height: `${(m.expenses / max) * 100}%` }} title={`Expenses ${f(m.expenses)}`} />
                </div>
                <span className="text-[10px] text-mut">{m.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-mut"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-ac" />Revenue</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-wn" />Expenses</span></div>
        </div>

        <div className={ui.card}>
          <div className={ui.ey}>Project budgets</div>
          <div className="mt-2 space-y-3">
            {budgeted.map((p: any) => { const spent = projectSpend(ops, p); const pct = Math.min(100, (spent / Number(p.budget || 1)) * 100); return (
              <Link key={p.id} href={`/projects/${p.id}`} className="block text-sm">
                <div className="flex justify-between"><b>{p.name}</b><span className={spent > Number(p.budget) ? "text-red-500" : "text-mut"}>{p.budget_currency} {f(spent)} / {f(Number(p.budget))}</span></div>
                <div className="mt-1 h-1.5 rounded bg-line"><div className={`h-full rounded ${spent > Number(p.budget) ? "bg-red-500" : "bg-ac"}`} style={{ width: `${pct}%` }} /></div>
              </Link>); })}
            {!budgeted.length && <p className="text-sm text-mut">No budgets yet. Set one on a project page.</p>}
          </div>
        </div>
      </div>

      <form action={addExpense} className={ui.card}>
        <div className={ui.ey}>Record an expense</div>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <input name="description" required placeholder="What was it for?" className={`${ui.input} md:col-span-2`} />
          <input name="amount" type="number" min="0" step="0.01" required placeholder="Amount" className={ui.input} />
          <select name="currency" className={ui.input}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select name="category" className={ui.input}>{EXPENSE_CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="date" type="date" defaultValue={today} aria-label="Date" className={ui.input} />
          <select name="project" className={`${ui.input} md:col-span-2`}><option value="">Not linked to a project</option>{ws.projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className={ui.pri}>Record expense</button>
        </div>
      </form>

      <div className={ui.card}>
        <div className={ui.ey}>Recent expenses</div>
        <div className="mt-2 divide-y divide-line">
          {ops.expenses.slice(0, 25).map((e: any) => (
            <div key={e.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <div className="min-w-40 flex-1"><b>{e.description}</b><div className="text-xs text-mut">{e.category} · {e.expense_date}{projName(e.project_id) ? ` · ${projName(e.project_id)}` : ""}</div></div>
              <b>{e.currency} {Number(e.amount).toLocaleString()}</b>
              {can(role, "company.edit") && <form action={deleteExpense}><input type="hidden" name="id" value={e.id} /><button className="text-xs text-red-500">Delete</button></form>}
            </div>
          ))}
          {!ops.expenses.length && <p className="py-2 text-sm text-mut">No expenses yet.</p>}
        </div>
      </div>
    </div>
  );
}
