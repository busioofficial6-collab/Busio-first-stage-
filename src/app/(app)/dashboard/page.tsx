import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace, opsAttention, weekly } from "@/lib/data";
import { ago } from "@/lib/utils";
import { ui } from "@/components/ui";
import Sparkline from "@/components/sparkline";
import DashTabs from "@/components/dash-tabs";
import NiaButton from "@/components/nia-button";
import Empty from "@/components/empty";

export const metadata = { title: "Dashboard" };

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
    "purchase.recorded": `Purchase recorded: ${a.metadata?.currency} ${a.metadata?.amount}`,
    "expense.logged": `Expense recorded: ${a.metadata?.currency} ${a.metadata?.amount}`,
    "invoice.created": `Invoice ${a.metadata?.number} created`,
    "invoice.status_changed": `Invoice ${a.metadata?.number} marked ${a.metadata?.to}`,
    "leave.decided": `A leave request was ${a.metadata?.status}`,
  } as Record<string, string>)[a.action] ?? a.action;

function Kpi({ label, value, sub, series }: { label: string; value: string | number; sub: string; series?: number[] }) {
  return (
    <div className={ui.card}>
      <div className={ui.ey}>{label}</div>
      <div className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight">{value}</div>
      <div className="text-xs font-semibold text-ok">{sub}</div>
      {series && <Sparkline data={series} />}
    </div>
  );
}

export default async function Dashboard() {
  const { supabase, membership, name } = await requireMembership();
  const co = membership.company;
  const role = membership.role as string;
  const lead = ["owner", "admin", "manager"].includes(role);
  const ws = await loadWorkspace(supabase, co.id);
  const ops = await loadOps(supabase, co.id);
  const attention = [...ws.attention, ...opsAttention(ws, ops, role)];
  const { data: logs } = await supabase.from("audit_logs").select("id, action, metadata, created_at")
    .eq("company_id", co.id).order("created_at", { ascending: false }).limit(10);

  const delta = (s: number[]) => s[s.length - 1] - s[Math.max(0, s.length - 5)];
  const people = weekly(ws.members.map((m: any) => ({ date: m.createdAt })));
  const custs = weekly(ws.customers.map((c: any) => ({ date: c.created_at })));
  const projs = weekly(ws.projects.map((p: any) => ({ date: p.created_at })));
  const activeP = ws.projects.filter((p: any) => p.status === "active").length;
  const totals: Record<string, number> = {};
  for (const p of ws.purchases) if (p.status === "active") totals[p.currency] = (totals[p.currency] ?? 0) + Number(p.amount);
  const cur = Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "USD";
  const rev = weekly(ws.purchases.filter((p: any) => p.status === "active" && p.currency === cur).map((p: any) => ({ date: p.purchased_at, v: Number(p.amount) })));
  const doneTasks = ws.tasks.filter((t: any) => t.status === "done");
  const mine = ws.tasks.filter((t: any) => t.assignee_id === membership.id && t.status !== "done");
  const first = name === "there" ? "there" : name.split(" ")[0];
  const top = attention[0];

  const overview = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Headcount" value={ws.members.length} sub={`+${delta(people)} in 4 weeks`} series={people} />
        <Kpi label="Customers" value={ws.customers.length} sub={`+${delta(custs)} in 4 weeks`} series={custs} />
        <Kpi label="Active projects" value={activeP} sub={`${ws.projects.length} in total`} series={projs} />
        {lead
          ? <Kpi label={`Revenue (${cur})`} value={(totals[cur] ?? 0).toLocaleString()} sub={`+${Math.round(delta(rev)).toLocaleString()} in 4 weeks`} series={rev} />
          : <Kpi label="Tasks done" value={doneTasks.length} sub={`of ${ws.tasks.length} tasks`} />}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${ui.card} lg:col-span-2`}>
          <div className={ui.ey}>Your focus today</div>
          <div className="mt-3 space-y-2">
            {attention.map((a, i) => (
              <Link key={i} href={a.href} className="flex min-h-11 items-center gap-3 rounded-xl bg-bg px-3 py-2.5 text-sm hover:outline hover:outline-1 hover:outline-ac">
                <span className="h-5 w-5 flex-none rounded-md border-2 border-mut" aria-hidden="true" />
                <span className="flex-1">{a.title}</span>
                <span className={ui.tag}>{a.cta}</span>
              </Link>
            ))}
            {!attention.length && (
              <div className="flex items-center gap-3 rounded-xl bg-bg px-3 py-3 text-sm">
                <span className="grid h-5 w-5 place-items-center rounded-md bg-ok text-white"><Check className="h-3.5 w-3.5" /></span>Everything is in order.
              </div>
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-nia/30 bg-nia/10 p-4">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[.12em] text-nia"><Sparkles className="h-3.5 w-3.5" />Nia suggests</div>
          <p className="mt-3 text-sm leading-relaxed">{top ? `${top.title}. Want help sorting it out?` : "Everything looks healthy. Ask me for a quick weekly briefing."}</p>
          <NiaButton prompt={top ? `Help me with this: ${top.title}` : "Write a short weekly briefing for the company: highlights, risks and what to do next."} send
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-nia px-4 text-sm font-semibold text-white hover:brightness-110">
            {top ? "Ask Nia" : "Get briefing"}<ArrowRight className="h-4 w-4" />
          </NiaButton>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.ey}>My open tasks</div>
        <div className="mt-3 space-y-2">
          {mine.slice(0, 6).map((t: any) => (
            <Link key={t.id} href={`/projects/${t.project_id}`} className="flex min-h-11 items-center gap-3 rounded-xl bg-bg px-3 py-2.5 text-sm hover:outline hover:outline-1 hover:outline-ac">
              <span className="flex-1">{t.title}</span>{t.due_date && <span className="text-xs text-mut">due {t.due_date}</span>}
            </Link>
          ))}
          {!mine.length && <p className="rounded-xl bg-bg px-3 py-4 text-center text-sm text-mut">Nothing is assigned to you right now.</p>}
        </div>
      </div>
    </div>
  );

  const isLead = (r: string) => r !== "employee" && r !== "external";
  const health = (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {ws.teams.map((t: any) => {
        const ms = ws.members.filter((m: any) => m.teamId === t.id);
        const leader = ms.find((m: any) => isLead(m.role));
        const ok = ms.length > 0 && !!leader;
        return (
          <div key={t.id} className={ui.card}>
            <div className="flex items-start justify-between gap-2"><b>{t.name}</b><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ok ? "bg-ok/10 text-ok" : "bg-wn/10 text-wn"}`}>{ok ? "Healthy" : "Needs action"}</span></div>
            <p className="mt-1 text-sm text-mut">{ms.length} {ms.length === 1 ? "person" : "people"} · {leader ? `Led by ${leader.name}` : "No manager yet"}</p>
          </div>
        );
      })}
      {!ws.teams.length && <Empty title="No teams yet" text="Teams show who works on what, and who leads them." href="/people" cta="Create a team" />}
    </div>
  );

  const activity = (
    <div className={ui.card}>
      <div className="space-y-2">
        {(logs ?? []).map((l: any) => (
          <div key={l.id} className="flex items-center gap-3 rounded-xl bg-bg px-3 py-2.5 text-sm">
            <span className="h-1.5 w-1.5 flex-none rounded-full bg-ac" /><span className="flex-1">{describe(l)}</span><span className="text-xs text-mut">{ago(l.created_at)}</span>
          </div>
        ))}
        {!logs?.length && <p className="rounded-xl bg-bg px-3 py-6 text-center text-sm text-mut">Activity appears here for owners and admins.</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1226] via-[#0f2250] to-[#17306b] p-6 text-white md:p-9">
        <svg viewBox="0 0 400 220" className="pointer-events-none absolute inset-y-0 right-0 h-full w-3/5 opacity-40" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          <g fill="#0a1226" stroke="#4f6fc0"><path d="M40 220V90l70-24v154zM130 220V24l80-14v210zM230 220V76l70-20v164zM320 220V120l80-16v116z" /></g>
          <g stroke="#4f6fc0" opacity=".5"><path d="M140 44h60M140 78h60M140 112h60M140 146h60M50 110h50M50 140h50M240 96h50M240 126h50M240 156h50" /></g>
        </svg>
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[.14em]"><span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />LIVE WORKSPACE</span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">Welcome back, {first}</h1>
          <p className="mt-1 text-sm text-slate-300">{co.name} · {ws.members.length} people · {ws.projects.length} projects · {ws.customers.length} customers</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/projects" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#0a1226] hover:bg-slate-100">View projects<ArrowRight className="h-4 w-4" /></Link>
            <NiaButton prompt="Write a short weekly briefing for the company: highlights, risks and what to do next." send className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 text-sm font-semibold hover:bg-white/20"><Sparkles className="h-4 w-4" />Weekly briefing</NiaButton>
          </div>
        </div>
      </section>
      <DashTabs overview={overview} health={health} activity={activity} />
    </div>
  );
}
