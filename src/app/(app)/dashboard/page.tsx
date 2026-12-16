import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace, opsAttention } from "@/lib/data";
import { ago, revenueText } from "@/lib/utils";
import { ui } from "@/components/ui";

const describe = (a: any) =>
  ({
    "company.created": "Workspace created",
    "member.role_changed": `Role changed from ${a.metadata?.from} to ${a.metadata?.to}`,
    "member.removed": "A member was removed",
    "invitation.created": `Invitation sent to ${a.metadata?.email}`,
    "invitation.accepted": `${a.metadata?.email} joined`,
    "project.created": `Project “${a.metadata?.name}” created`,
    "project.status_changed": `“${a.metadata?.name}” moved to ${a.metadata?.to}`,
    "product.created": `Product “${a.metadata?.name}” registered`,
    "customer.created": `Customer “${a.metadata?.name}” added`,
    "expense.logged": `Expense recorded: ${a.metadata?.currency} ${a.metadata?.amount}`,
    "invoice.created": `Invoice ${a.metadata?.number} created`,
    "invoice.status_changed": `Invoice ${a.metadata?.number} marked ${a.metadata?.to}`,
    "leave.decided": `A leave request was ${a.metadata?.status}`,
    "purchase.recorded": `Purchase recorded: ${a.metadata?.currency} ${a.metadata?.amount}`,
  } as Record<string, string>)[a.action] ?? a.action;

export default async function Dashboard() {
  const { supabase, membership, name } = await requireMembership();
  const co = membership.company;
  const ws = await loadWorkspace(supabase, co.id);
  const ops = await loadOps(supabase, co.id);
  const attention = [...ws.attention, ...opsAttention(ws, ops, membership.role)];
  const { data: logs } = await supabase
    .from("audit_logs").select("id, action, metadata, created_at")
    .eq("company_id", co.id).order("created_at", { ascending: false }).limit(6);

  const done = ws.steps.filter((s) => s[1]).length;
  const leaders = ws.members.filter((m: any) => ["owner", "admin", "manager"].includes(m.role)).length;
  const activeProjects = ws.projects.filter((p: any) => p.status === "active").length;
  const live = ws.products.filter((p: any) => p.status === "launched").length;
  const kpis: [string, number | string, string][] = [
    ["Headcount", ws.members.length, `${leaders} leaders · ${ws.teams.length} teams`],
    ["Active projects", activeProjects, `${ws.projects.length} in total`],
    ["Expenses", revenueText(ops.expenses, "None yet"), "All recorded"],
    ["Products live", live, `${ws.products.length} registered`],
    ["Customers", ws.customers.length, `${ws.tickets.filter((t: any) => t.status !== "resolved").length} open requests`],
    ["Revenue", revenueText(ws.purchases.filter((p: any) => p.status === "active")), "Active purchases"],
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-gradient-to-br from-[#0a1226] via-[#0f2250] to-[#17306b] p-7 text-white md:p-9">
        <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] tracking-[.14em]">LIVE WORKSPACE</span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Welcome back, {name.split(" ")[0]}</h1>
        <p className="mt-1 text-slate-300">{co.name} · {ws.members.length} people · {ws.projects.length} projects · {ws.customers.length} customers</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href="/projects" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0a1226]">View projects</Link>
          <span className="text-xs text-slate-300">{done} of {ws.steps.length} setup steps done</span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map(([l, v, s]) => (
          <div key={l} className={ui.card}>
            <div className={ui.ey}>{l}</div>
            <div className={`mt-1 font-semibold tracking-tight ${typeof v === "number" ? "text-3xl" : "text-xl"}`}>{v}</div>
            <div className="text-xs text-mut">{s}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={ui.card}>
          <div className={ui.ey}>Your focus today</div>
          <div className="mt-2 space-y-2">
            {attention.map((a, i) => (
              <Link key={i} href={a.href} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2.5 text-sm hover:outline hover:outline-ac">
                <span className="h-4 w-4 rounded border-2 border-mut" />
                <span className="flex-1">{a.title}</span>
                <span className={ui.tag}>{a.cta}</span>
              </Link>
            ))}
            {!attention.length && <div className="rounded-lg bg-bg px-3 py-2.5 text-sm">Everything is in order.</div>}
          </div>
        </div>
        <div className={ui.card}>
          <div className={ui.ey}>Recent activity</div>
          <div className="mt-2 space-y-2">
            {(logs ?? []).map((l: any) => (
              <div key={l.id} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2.5 text-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-ac" />
                <span className="flex-1">{describe(l)}</span>
                <span className="text-xs text-mut">{ago(l.created_at)}</span>
              </div>
            ))}
            {!logs?.length && <div className="rounded-lg bg-bg px-3 py-2.5 text-sm text-mut">Activity is visible to owners and admins.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
