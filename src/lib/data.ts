// Loads everything the dashboard, pages and Nia need in one place.
export async function loadWorkspace(supabase: any, companyId: string) {
  const [m, t, tm, p, i, pj, tk, pr, cu, pu, su, fb, ev] = await Promise.all([
    supabase.from("memberships").select("id, user_id, role, created_at").eq("company_id", companyId).order("created_at"),
    supabase.from("teams").select("id, name").eq("company_id", companyId).order("name"),
    supabase.from("team_members").select("team_id, membership_id").eq("company_id", companyId),
    supabase.from("profiles").select("id, full_name"),
    supabase.from("invitations").select("id, email, role, token, team_id, created_at")
      .eq("company_id", companyId).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name, description, objective, status, manager_id, due_date, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, project_id, title, status, assignee_id, due_date")
      .eq("company_id", companyId).order("created_at"),
    supabase.from("products").select("id, name, description, status, version, price, currency, project_id, manager_id, launched_at, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("customers").select("id, name, email, phone, org, segment, status, notes, created_at")
      .eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("purchases").select("id, customer_id, product_id, amount, currency, kind, status, purchased_at")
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
