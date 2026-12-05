// Loads everything the dashboard, people page and Nia need in one place.
export async function loadWorkspace(supabase: any, companyId: string) {
  const [m, t, tm, p, i] = await Promise.all([
    supabase.from("memberships").select("id, user_id, role, created_at").eq("company_id", companyId).order("created_at"),
    supabase.from("teams").select("id, name").eq("company_id", companyId).order("name"),
    supabase.from("team_members").select("team_id, membership_id").eq("company_id", companyId),
    supabase.from("profiles").select("id, full_name"),
    supabase.from("invitations").select("id, email, role, token, team_id, created_at")
      .eq("company_id", companyId).eq("status", "pending").order("created_at", { ascending: false }),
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

  const isLead = (r: string) => r !== "employee" && r !== "external";
  const attention: { title: string; cta: string }[] = [];
  for (const team of teams) {
    const ms = members.filter((x: any) => x.teamId === team.id);
    if (!ms.length) attention.push({ title: `${team.name} has no members`, cta: "Invite" });
    else if (!ms.some((x: any) => isLead(x.role))) attention.push({ title: `${team.name} has no manager`, cta: "Assign" });
  }
  if (invites.length) attention.push({ title: `${invites.length} pending invitation${invites.length > 1 ? "s" : ""}`, cta: "Review" });

  const steps: [string, boolean][] = [
    ["Create the company workspace", true],
    ["Add at least 3 people", members.length >= 3],
    ["Create a team", teams.length > 0],
    ["Give every team a manager", teams.length > 0 && !attention.some((a) => a.title.includes("no manager") || a.title.includes("no members"))],
    ["Clear pending invitations", invites.length === 0],
  ];
  return { members, teams, invites, attention, steps };
}
