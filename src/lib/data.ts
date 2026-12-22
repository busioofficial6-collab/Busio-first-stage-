import { cache } from "react";
// Loads everything the dashboard, pages and Nia need in one place.
async function loadWorkspaceInner(supabase: any, companyId: string) {
  const [m, t, tm, p, i, pj, tk, pr, cu, pu, su, fb, ev] = await Promise.all([
    supabase.from("memberships").select("id, user_id, role, created_at").eq("company_id", companyId).order("created_at"),
    supabase.from("teams").select("id, name").eq("company_id", companyId).order("name"),
    supabase.from("team_members").select("team_id, membership_id").eq("company_id", companyId),
    supabase.from("profiles").select("id, full_name"),
    supabase.from("invitations").select("id, email, role, token, team_id, created_at")
      .eq("company_id", companyId).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name, description, objective, status, manager_id, due_date, budget, budget_currency, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, project_id, title, status, assignee_id, due_date")
      .eq("company_id", companyId).order("created_at"),
    supabase.from("products").select("id, name, description, status, version, price, currency, project_id, manager_id, launched_at, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("customers").select("id, name, email, phone, org, segment, status, notes, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("purchases").select("id, customer_id, product_id, amount, currency, kind, billing_interval, status, purchased_at")
      .eq("company_id", companyId).order("purchased_at", { ascending: false }),
    supabase.from("support_requests").select("id, customer_id, product_id, subject, details, status, priority, assigned_to, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("feedback").select("id, customer_id, product_id, rating, comment, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("events").select("id, title, description, event_date, start_time, created_by")
      .eq("company_id", companyId).order("event_date"),
  ]);

  const names = new Map<string, string>((p.data ?? []).map((x: any) => [x.id, x.full_name]));
  const teamOf = new Map<string, string>((tm.data ?? []).map((x: any) => [x.membership_id, x.team_id]));
  const teams: any[] = t.data ?? [];
  const members = (m.data ?? []).map((x: any) => ({
    id: x.id as string,
    userId: x.user_id as string,
    role: x.role as string,
    name: (names.get(x.user_id) || "Member") as string,
    teamId: (teamOf.get(x.id) ?? null) as string | null,
    createdAt: x.created_at as string,
  }));
  const invites: any[] = i.data ?? [];
  const projects: any[] = pj.data ?? [];
  const tasks: any[] = tk.data ?? [];
  const products: any[] = pr.data ?? [];
  const customers: any[] = cu.data ?? [];
  const purchases: any[] = pu.data ?? [];
  const tickets: any[] = su.data ?? [];
  const feedback: any[] = fb.data ?? [];
  const events: any[] = ev.data ?? [];
  const memberName = (id: string | null) => members.find((x: any) => x.id === id)?.name ?? "Unassigned";

  const isLead = (r: string) => r !== "employee" && r !== "external";
  const today = new Date().toISOString().slice(0, 10);
  const attention: { title: string; cta: string; href: string }[] = [];
  for (const team of teams) {
    const ms = members.filter((x: any) => x.teamId === team.id);
    if (!ms.length) attention.push({ title: `${team.name} has no members`, cta: "Invite", href: "/people" });
    else if (!ms.some((x: any) => isLead(x.role))) attention.push({ title: `${team.name} has no manager`, cta: "Assign", href: "/people" });
  }
  for (const pjt of projects.filter((x: any) => x.status !== "completed" && !x.manager_id))
    attention.push({ title: `${pjt.name} has no project manager`, cta: "Assign", href: `/projects/${pjt.id}` });
  const overdue = tasks.filter((x: any) => x.status !== "done" && x.due_date && x.due_date < today).length;
  if (overdue) attention.push({ title: `${overdue} overdue task${overdue > 1 ? "s" : ""}`, cta: "Review", href: "/projects" });
  const openT = tickets.filter((x: any) => x.status !== "resolved").length;
  if (openT) attention.push({ title: `${openT} open support request${openT > 1 ? "s" : ""}`, cta: "Review", href: "/customers" });
  if (invites.length) attention.push({ title: `${invites.length} pending invitation${invites.length > 1 ? "s" : ""}`, cta: "Review", href: "/people" });

  const noIssues = !attention.some((a) => a.title.includes("no manager") || a.title.includes("no members"));
  const steps: [string, boolean][] = [
    ["Create the company workspace", true],
    ["Add at least 3 people", members.length >= 3],
    ["Create a team", teams.length > 0],
    ["Give every team a manager", teams.length > 0 && noIssues],
    ["Clear pending invitations", invites.length === 0],
    ["Start your first project", projects.length > 0],
    ["Add your first customer", customers.length > 0],
  ];
  return { members, teams, invites, projects, tasks, products, customers, purchases, tickets, feedback, events, attention, steps, memberName };
}

/* ---------- Finance and HR data ---------- */
async function loadOpsInner(supabase: any, cid: string) {
  const [ex, inv, it, lv, jb, cd, ob, rv] = await Promise.all([
    supabase.from("expenses").select("id, description, amount, currency, category, expense_date, project_id").eq("company_id", cid).order("expense_date", { ascending: false }),
    supabase.from("invoices").select("id, customer_id, product_id, number, status, currency, issue_date, due_date, notes, purchase_id").eq("company_id", cid).order("created_at", { ascending: false }),
    supabase.from("invoice_items").select("id, invoice_id, description, quantity, unit_price").eq("company_id", cid),
    supabase.from("leave_requests").select("id, membership_id, type, start_date, end_date, reason, status, decided_by").eq("company_id", cid).order("start_date", { ascending: false }),
    supabase.from("jobs").select("id, title, department, description, status").eq("company_id", cid).order("created_at", { ascending: false }),
    supabase.from("candidates").select("id, job_id, name, email, phone, stage, interview_date, notes").eq("company_id", cid).order("created_at", { ascending: false }),
    supabase.from("onboarding_tasks").select("id, membership_id, title, done").eq("company_id", cid).order("created_at"),
    supabase.from("reviews").select("id, membership_id, reviewer_id, period, rating, strengths, improvements, created_at").eq("company_id", cid).order("created_at", { ascending: false }),
  ]);
  return {
    expenses: (ex.data ?? []) as any[], invoices: (inv.data ?? []) as any[], items: (it.data ?? []) as any[],
    leave: (lv.data ?? []) as any[], jobs: (jb.data ?? []) as any[], candidates: (cd.data ?? []) as any[],
    onboarding: (ob.data ?? []) as any[], reviews: (rv.data ?? []) as any[],
  };
}

export const invoiceTotal = (items: any[], invoiceId: string) =>
  items.filter((i) => i.invoice_id === invoiceId).reduce((a, i) => a + Number(i.quantity) * Number(i.unit_price), 0);

export function financeSummary(ws: any, ops: any) {
  const today = new Date().toISOString().slice(0, 10);
  const cur: Record<string, { revenue: number; expenses: number; mrr: number; outstanding: number; overdue: number }> = {};
  const g = (c: string) => (cur[c] ??= { revenue: 0, expenses: 0, mrr: 0, outstanding: 0, overdue: 0 });
  for (const p of ws.purchases) {
    if (p.status !== "active") continue;
    const a = Number(p.amount);
    g(p.currency).revenue += a;
    if (p.kind === "subscription") g(p.currency).mrr += p.billing_interval === "yearly" ? a / 12 : a;
  }
  for (const e of ops.expenses) g(e.currency).expenses += Number(e.amount);
  for (const i of ops.invoices) {
    if (i.status !== "sent") continue;
    const t = invoiceTotal(ops.items, i.id);
    g(i.currency).outstanding += t;
    if (i.due_date && i.due_date < today) g(i.currency).overdue += t;
  }
  return cur;
}

export function monthly(ws: any, ops: any, currency: string, n = 6) {
  const now = new Date();
  const out: { key: string; label: string; revenue: number; expenses: number }[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1));
    out.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), revenue: 0, expenses: 0 });
  }
  for (const p of ws.purchases) if (p.status === "active" && p.currency === currency) { const m = out.find((x) => x.key === String(p.purchased_at).slice(0, 7)); if (m) m.revenue += Number(p.amount); }
  for (const e of ops.expenses) if (e.currency === currency) { const m = out.find((x) => x.key === String(e.expense_date).slice(0, 7)); if (m) m.expenses += Number(e.amount); }
  return out;
}

export const projectSpend = (ops: any, p: any) =>
  ops.expenses.filter((e: any) => e.project_id === p.id && e.currency === p.budget_currency).reduce((a: number, e: any) => a + Number(e.amount), 0);

export function opsAttention(ws: any, ops: any, role: string) {
  const a: { title: string; cta: string; href: string }[] = [];
  const today = new Date().toISOString().slice(0, 10);
  const lead = ["owner", "admin", "manager"].includes(role);
  const pend = ops.leave.filter((l: any) => l.status === "pending").length;
  if (lead && pend) a.push({ title: `${pend} leave request${pend > 1 ? "s" : ""} waiting`, cta: "Decide", href: "/hr?tab=leave" });
  const od = ops.invoices.filter((i: any) => i.status === "sent" && i.due_date && i.due_date < today).length;
  if (od) a.push({ title: `${od} overdue invoice${od > 1 ? "s" : ""}`, cta: "Review", href: "/finance/invoices" });
  for (const p of ws.projects) if (p.budget != null && projectSpend(ops, p) > Number(p.budget)) a.push({ title: `${p.name} is over budget`, cta: "Review", href: `/projects/${p.id}` });
  return a;
}

export const loadWorkspace = cache(loadWorkspaceInner);
export const loadOps = cache(loadOpsInner);

/** Cumulative weekly totals for sparklines, from real timestamps. */
export function weekly(rows: { date: string; v?: number }[], weeks = 8) {
  const now = Date.now();
  const out: number[] = [];
  for (let k = weeks - 1; k >= 0; k--) {
    const end = now - k * 7 * 864e5;
    out.push(rows.reduce((a, r) => (r.date && new Date(r.date).getTime() <= end ? a + (r.v ?? 1) : a), 0));
  }
  return out;
}
