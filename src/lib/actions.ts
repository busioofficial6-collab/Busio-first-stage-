"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { origin } from "@/lib/utils";

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const refresh = () => revalidatePath("/", "layout");
const flash = (path: string, kind: "error" | "ok", msg: string): never =>
  redirect(`${path}?${kind}=${encodeURIComponent(msg)}`);
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");
const denied = "Your role doesn’t allow that.";
const friendly = (e: any) =>
  /schema cache|does not exist/i.test(e?.message ?? "")
    ? "This feature needs the Phase 2 database update. Run the Phase 2 SQL file in Supabase first."
    : e?.code === "42501" || /row-level security|permission denied/i.test(e?.message ?? "")
    ? denied
    : e?.message ?? "Something went wrong.";

/* ---------- Auth ---------- */
export async function signIn(fd: FormData) {
  const supabase = await createClient();
  const next = safeNext(clean(fd.get("next")));
  const { error } = await supabase.auth.signInWithPassword({
    email: clean(fd.get("email")),
    password: clean(fd.get("password")),
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signUp(fd: FormData) {
  const supabase = await createClient();
  const next = safeNext(clean(fd.get("next")));
  const { data, error } = await supabase.auth.signUp({
    email: clean(fd.get("email")),
    password: clean(fd.get("password")),
    options: {
      data: { full_name: clean(fd.get("full_name")) },
      emailRedirectTo: `${await origin()}/auth/callback`,
    },
  });
  if (error) redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  if (!data.session)
    redirect(`/login?ok=${encodeURIComponent("Check your email to confirm your account, then sign in.")}&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/* ---------- Company ---------- */
export async function createCompany(fd: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_company", {
    p_name: clean(fd.get("name")),
    p_industry: clean(fd.get("industry")) || null,
    p_country: clean(fd.get("country")) || null,
  });
  if (error) flash("/onboarding", "error", friendly(error));
  refresh();
  redirect("/dashboard");
}

export async function updateCompany(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const { data, error } = await supabase
    .from("companies")
    .update({
      name: clean(fd.get("name")),
      industry: clean(fd.get("industry")) || null,
      country: clean(fd.get("country")) || null,
      tagline: clean(fd.get("tagline")) || null,
    })
    .eq("id", membership.company.id)
    .select("id");
  if (error || !data?.length) flash("/company", "error", error ? friendly(error) : denied);
  refresh();
  flash("/company", "ok", "Company profile saved.");
}

/* ---------- People ---------- */
export async function inviteMember(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const email = clean(fd.get("email")).toLowerCase();
  if (!email.includes("@")) flash("/people", "error", "Enter a valid email address.");
  const { error } = await supabase.from("invitations").insert({
    company_id: membership.company.id,
    email,
    role: clean(fd.get("role")) || "employee",
    team_id: clean(fd.get("team")) || null,
  });
  if (error) flash("/people", "error", error.code === "23505" ? "That email already has a pending invitation." : friendly(error));
  refresh();
  flash("/people", "ok", "Invitation created. Copy its link below and send it to them.");
}

export async function revokeInvite(fd: FormData) {
  const { supabase } = await requireMembership();
  const { data, error } = await supabase
    .from("invitations").update({ status: "revoked" }).eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash("/people", "error", error ? friendly(error) : denied);
  refresh();
  flash("/people", "ok", "Invitation cancelled.");
}

export async function setMember(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const id = clean(fd.get("id"));
  const { data, error } = await supabase.from("memberships").update({ role: clean(fd.get("role")) }).eq("id", id).select("id");
  if (error || !data?.length) flash("/people", "error", error ? friendly(error) : denied);
  await supabase.from("team_members").delete().eq("membership_id", id);
  const team = clean(fd.get("team"));
  if (team) {
    const r = await supabase.from("team_members").insert({ company_id: membership.company.id, team_id: team, membership_id: id });
    if (r.error) flash("/people", "error", friendly(r.error));
  }
  refresh();
  flash("/people", "ok", "Saved.");
}

export async function removeMember(fd: FormData) {
  const { supabase } = await requireMembership();
  const { data, error } = await supabase.from("memberships").delete().eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash("/people", "error", error ? friendly(error) : denied);
  refresh();
  flash("/people", "ok", "Member removed.");
}

export async function createTeam(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const name = clean(fd.get("name"));
  if (!name) flash("/people", "error", "Enter a team name.");
  const { error } = await supabase.from("teams").insert({ company_id: membership.company.id, name });
  if (error) flash("/people", "error", error.code === "23505" ? "A team with that name already exists." : friendly(error));
  refresh();
  flash("/people", "ok", `Team “${name}” created.`);
}

export async function acceptInvite(fd: FormData) {
  const supabase = await createClient();
  const token = clean(fd.get("token"));
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) flash(`/invite/${token}`, "error", friendly(error));
  refresh();
  redirect("/dashboard");
}

/* ---------- Nia (runs with the user's own permissions; the database enforces them) ---------- */
export async function askNia(text: string): Promise<string> {
  const { supabase, membership } = await requireMembership();
  const cid = membership.company.id as string;
  const l = text.toLowerCase();
  const ws = await loadWorkspace(supabase, cid);
  const email = text.match(/[^\s@]+@[^\s@]+\.[^\s@]+/)?.[0].toLowerCase();
  const team = ws.teams.find((t: any) => l.includes(t.name.toLowerCase()));
  const find = (s: string) =>
    ws.members.find((m: any) => m.name !== "Member" && (s.includes(m.name.toLowerCase()) || s.includes(m.name.split(" ")[0].toLowerCase())));
  let m: RegExpMatchArray | null;

  if (/\binvite\b/.test(l)) {
    if (!email) return "Who should I invite? Try “Invite sam@acme.co to Design as manager”.";
    const role = ["admin", "manager", "external", "employee"].find((r) => l.includes(r)) ?? "employee";
    const { data, error } = await supabase
      .from("invitations")
      .insert({ company_id: cid, email, role, team_id: team?.id ?? null })
      .select("token").single();
    if (error) return error.code === "23505" ? `${email} already has a pending invitation.` : friendly(error);
    refresh();
    return `Done. Send ${email} this link so they can join as ${role}:\n${await origin()}/invite/${data.token}`;
  }

  if ((m = text.match(/(?:create|add|new|start)\s+(?:a\s+)?(?:new\s+)?project\s+(?:called\s+|named\s+)?(.+)/i))) {
    const name = m[1].trim().replace(/[.!?]+$/, "");
    const { error } = await supabase.from("projects").insert({ company_id: cid, name });
    if (error) return friendly(error);
    refresh();
    return `Created the project “${name}”. Open Projects to set a manager and add tasks.`;
  }

  if ((m = text.match(/(?:create|add|new|register)\s+(?:a\s+)?(?:new\s+)?product\s+(?:called\s+|named\s+)?(.+)/i))) {
    const name = m[1].trim().replace(/[.!?]+$/, "");
    const { error } = await supabase.from("products").insert({ company_id: cid, name });
    if (error) return friendly(error);
    refresh();
    return `Registered the product “${name}”. Open Products to set its version and price.`;
  }

  if ((m = text.match(/(?:create|add|new|register)\s+(?:a\s+)?(?:new\s+)?customer\s+(?:called\s+|named\s+)?(.+)/i))) {
    const name = m[1].trim().replace(/[.!?]+$/, "");
    const { error } = await supabase.from("customers").insert({ company_id: cid, name });
    if (error) return friendly(error);
    refresh();
    return `Added “${name}” as a lead. Open Customers to add their details and purchases.`;
  }

  if ((m = text.match(/(?:create|add|new|make)\s+(?:a\s+)?(?:new\s+)?team\s+(?:called\s+|named\s+)?(.+)/i))) {
    const name = m[1].trim().replace(/[.!?]+$/, "");
    const { error } = await supabase.from("teams").insert({ company_id: cid, name });
    if (error) return error.code === "23505" ? `A team called ${name} already exists.` : friendly(error);
    refresh();
    return `Created the ${name} team. It’s empty. Want me to invite someone to it?`;
  }

  if ((m = l.match(/(?:make|promote|change|set)\s+(.+?)\s+(?:to|as|a|an)?\s*(admin|manager|employee|external)\b/))) {
    const p = find(m[1]);
    if (!p) return "I couldn’t find that person. Check the Workforce page.";
    const { data, error } = await supabase.from("memberships").update({ role: m[2] }).eq("id", p.id).select("id");
    if (error || !data?.length) return error ? friendly(error) : denied;
    refresh();
    return `Done. ${p.name} is now ${m[2]}.`;
  }

  if (/\b(remove|delete)\b/.test(l)) {
    const p = find(l);
    if (!p) return "Who should I remove? Use their name.";
    const { data, error } = await supabase.from("memberships").delete().eq("id", p.id).select("id");
    if (error || !data?.length) return error ? friendly(error) : denied;
    refresh();
    return `Removed ${p.name}.`;
  }

  if (team && /who|show|list|member|team/.test(l)) {
    const ms = ws.members.filter((x: any) => x.teamId === team.id);
    return ms.length ? `${team.name} has ${ms.length}:\n` + ms.map((x: any) => `${x.name} (${x.role})`).join("\n") : `${team.name} has nobody yet.`;
  }

  if (/summar|overview|status|how many|attention|pending|brief/.test(l)) {
    return `${membership.company.name} has ${ws.members.length} people across ${ws.teams.length} teams, with ${ws.invites.length} pending invitations. Projects: ${ws.projects.filter((x: any) => x.status === "active").length} active of ${ws.projects.length}. Products: ${ws.products.filter((x: any) => x.status === "launched").length} launched of ${ws.products.length}. Customers: ${ws.customers.length}, open support requests: ${ws.tickets.filter((x: any) => x.status !== "resolved").length}.` +
      (ws.attention.length ? "\n\nNeeds you:\n" + ws.attention.map((a) => "• " + a.title).join("\n") : "\n\nNothing needs your attention.");
  }

  return "I can invite people, create teams, change roles, remove people, list a team’s members and summarise the company. Try “Summarize the company”.";
}

/* ---------- Projects and tasks ---------- */
export async function createProject(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const name = clean(fd.get("name"));
  if (!name) flash("/projects", "error", "Enter a project name.");
  const { data, error } = await supabase
    .from("projects")
    .insert({
      company_id: membership.company.id,
      name,
      description: clean(fd.get("description")) || null,
      objective: clean(fd.get("objective")) || null,
      manager_id: clean(fd.get("manager")) || null,
      due_date: clean(fd.get("due")) || null,
    })
    .select("id").single();
  if (error) flash("/projects", "error", friendly(error));
  refresh();
  redirect(`/projects/${data.id}`);
}

export async function updateProject(fd: FormData) {
  const { supabase } = await requireMembership();
  const id = clean(fd.get("id"));
  const { data, error } = await supabase
    .from("projects")
    .update({
      status: clean(fd.get("status")),
      manager_id: clean(fd.get("manager")) || null,
      due_date: clean(fd.get("due")) || null,
    })
    .eq("id", id).select("id");
  if (error || !data?.length) flash(`/projects/${id}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/projects/${id}`, "ok", "Project updated.");
}

export async function addTask(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const project = clean(fd.get("project"));
  const title = clean(fd.get("title"));
  if (!title) flash(`/projects/${project}`, "error", "Enter a task title.");
  const { error } = await supabase.from("tasks").insert({
    company_id: membership.company.id,
    project_id: project,
    title,
    assignee_id: clean(fd.get("assignee")) || null,
    due_date: clean(fd.get("due")) || null,
  });
  if (error) flash(`/projects/${project}`, "error", friendly(error));
  refresh();
  flash(`/projects/${project}`, "ok", "Task added.");
}

export async function setTask(fd: FormData) {
  const { supabase } = await requireMembership();
  const project = clean(fd.get("project"));
  const patch: any = { status: clean(fd.get("status")) };
  if (fd.has("assignee")) patch.assignee_id = clean(fd.get("assignee")) || null;
  const { data, error } = await supabase.from("tasks").update(patch).eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash(`/projects/${project}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/projects/${project}`, "ok", "Task saved.");
}

export async function deleteTask(fd: FormData) {
  const { supabase } = await requireMembership();
  const project = clean(fd.get("project"));
  const { data, error } = await supabase.from("tasks").delete().eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash(`/projects/${project}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/projects/${project}`, "ok", "Task deleted.");
}

/* ---------- Products ---------- */
export async function createProduct(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const name = clean(fd.get("name"));
  if (!name) flash("/products", "error", "Enter a product name.");
  const price = clean(fd.get("price"));
  const { error } = await supabase.from("products").insert({
    company_id: membership.company.id,
    name,
    description: clean(fd.get("description")) || null,
    status: clean(fd.get("status")) || "in_development",
    version: clean(fd.get("version")) || "1.0",
    price: price ? Number(price) : null,
    currency: clean(fd.get("currency")) || "USD",
    project_id: clean(fd.get("project")) || null,
    manager_id: clean(fd.get("manager")) || null,
  });
  if (error) flash("/products", "error", friendly(error));
  refresh();
  flash("/products", "ok", `Product “${name}” registered.`);
}

export async function updateProduct(fd: FormData) {
  const { supabase } = await requireMembership();
  const status = clean(fd.get("status"));
  const price = clean(fd.get("price"));
  const patch: any = {
    status,
    version: clean(fd.get("version")) || "1.0",
    price: price ? Number(price) : null,
  };
  if (status === "launched") patch.launched_at = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase.from("products").update(patch).eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash("/products", "error", error ? friendly(error) : denied);
  refresh();
  flash("/products", "ok", "Product updated.");
}

/** The connected loop: a finished project becomes a live product. */
export async function launchProduct(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const id = clean(fd.get("id"));
  const { data: pj } = await supabase.from("projects").select("id, name, description, manager_id").eq("id", id).maybeSingle();
  if (!pj) flash(`/projects/${id}`, "error", "Project not found.");
  const { error } = await supabase.from("products").insert({
    company_id: membership.company.id,
    name: pj.name,
    description: pj.description,
    status: "launched",
    launched_at: new Date().toISOString().slice(0, 10),
    project_id: pj.id,
    manager_id: pj.manager_id,
  });
  if (error) flash(`/projects/${id}`, "error", friendly(error));
  await supabase.from("projects").update({ status: "completed" }).eq("id", id);
  refresh();
  flash("/products", "ok", `“${pj.name}” is now live as a product.`);
}

/* ---------- Customers ---------- */
export async function createCustomer(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const name = clean(fd.get("name"));
  if (!name) flash("/customers", "error", "Enter the customer’s name.");
  const { data, error } = await supabase
    .from("customers")
    .insert({
      company_id: membership.company.id,
      name,
      email: clean(fd.get("email")) || null,
      phone: clean(fd.get("phone")) || null,
      org: clean(fd.get("org")) || null,
      segment: clean(fd.get("segment")) || null,
      status: clean(fd.get("status")) || "lead",
    })
    .select("id").single();
  if (error) flash("/customers", "error", friendly(error));
  refresh();
  redirect(`/customers/${data.id}`);
}

export async function updateCustomer(fd: FormData) {
  const { supabase } = await requireMembership();
  const id = clean(fd.get("id"));
  const { data, error } = await supabase
    .from("customers")
    .update({
      status: clean(fd.get("status")),
      segment: clean(fd.get("segment")) || null,
      phone: clean(fd.get("phone")) || null,
      email: clean(fd.get("email")) || null,
      notes: clean(fd.get("notes")) || null,
    })
    .eq("id", id).select("id");
  if (error || !data?.length) flash(`/customers/${id}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/customers/${id}`, "ok", "Customer updated.");
}

export async function addPurchase(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const c = clean(fd.get("customer"));
  const amount = Number(clean(fd.get("amount")));
  if (!(amount >= 0) || !clean(fd.get("amount"))) flash(`/customers/${c}`, "error", "Enter the amount.");
  const { error } = await supabase.from("purchases").insert({
    company_id: membership.company.id,
    customer_id: c,
    product_id: clean(fd.get("product")) || null,
    amount,
    currency: clean(fd.get("currency")) || "USD",
    kind: clean(fd.get("kind")) || "one_off",
  });
  if (error) flash(`/customers/${c}`, "error", friendly(error));
  await supabase.from("customers").update({ status: "active" }).eq("id", c).eq("status", "lead");
  refresh();
  flash(`/customers/${c}`, "ok", "Purchase recorded.");
}

export async function setPurchase(fd: FormData) {
  const { supabase } = await requireMembership();
  const c = clean(fd.get("customer"));
  const { data, error } = await supabase.from("purchases").update({ status: clean(fd.get("status")) }).eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash(`/customers/${c}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/customers/${c}`, "ok", "Purchase updated.");
}

export async function addTicket(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const c = clean(fd.get("customer"));
  const subject = clean(fd.get("subject"));
  if (!subject) flash(`/customers/${c}`, "error", "Enter a subject.");
  const { error } = await supabase.from("support_requests").insert({
    company_id: membership.company.id,
    customer_id: c,
    product_id: clean(fd.get("product")) || null,
    subject,
    details: clean(fd.get("details")) || null,
    priority: clean(fd.get("priority")) || "normal",
    assigned_to: clean(fd.get("assignee")) || null,
  });
  if (error) flash(`/customers/${c}`, "error", friendly(error));
  refresh();
  flash(`/customers/${c}`, "ok", "Support request logged.");
}

export async function setTicket(fd: FormData) {
  const { supabase } = await requireMembership();
  const c = clean(fd.get("customer"));
  const { data, error } = await supabase.from("support_requests").update({ status: clean(fd.get("status")) }).eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash(`/customers/${c}`, "error", error ? friendly(error) : denied);
  refresh();
  flash(`/customers/${c}`, "ok", "Support request updated.");
}

export async function addFeedback(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const c = clean(fd.get("customer"));
  const { error } = await supabase.from("feedback").insert({
    company_id: membership.company.id,
    customer_id: c,
    product_id: clean(fd.get("product")) || null,
    rating: Number(clean(fd.get("rating")) || 5),
    comment: clean(fd.get("comment")) || null,
  });
  if (error) flash(`/customers/${c}`, "error", friendly(error));
  refresh();
  flash(`/customers/${c}`, "ok", "Feedback recorded.");
}

/* ---------- Messages ---------- */
export async function postMessage(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const back = safeNext(clean(fd.get("back")));
  const body = clean(fd.get("body"));
  if (!body) redirect(back);
  const { error } = await supabase.from("messages").insert({
    company_id: membership.company.id,
    scope: clean(fd.get("scope")),
    scope_id: clean(fd.get("scope_id")) || null,
    author_id: membership.id,
    body,
  });
  if (error) redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(friendly(error))}`);
  refresh();
  redirect(back);
}

/* ---------- Calendar ---------- */
export async function addEvent(fd: FormData) {
  const { supabase, membership } = await requireMembership();
  const title = clean(fd.get("title"));
  const date = clean(fd.get("date"));
  if (!title || !date) flash("/calendar", "error", "Enter a title and a date.");
  const { error } = await supabase.from("events").insert({
    company_id: membership.company.id,
    title,
    description: clean(fd.get("description")) || null,
    event_date: date,
    start_time: clean(fd.get("time")) || null,
  });
  if (error) flash("/calendar", "error", friendly(error));
  refresh();
  flash("/calendar", "ok", "Event added.");
}

export async function deleteEvent(fd: FormData) {
  const { supabase } = await requireMembership();
  const { data, error } = await supabase.from("events").delete().eq("id", clean(fd.get("id"))).select("id");
  if (error || !data?.length) flash("/calendar", "error", error ? friendly(error) : denied);
  refresh();
  flash("/calendar", "ok", "Event deleted.");
}

/* ---------- Settings ---------- */
export async function updateProfile(fd: FormData) {
  const { supabase, userId } = await requireMembership();
  const { error } = await supabase.from("profiles").update({ full_name: clean(fd.get("full_name")) }).eq("id", userId);
  if (error) flash("/settings", "error", friendly(error));
  refresh();
  flash("/settings", "ok", "Profile saved.");
}

export async function leaveCompany() {
  const { supabase, membership } = await requireMembership();
  const { data, error } = await supabase.from("memberships").delete().eq("id", membership.id).select("id");
  if (error || !data?.length) flash("/settings", "error", "Owners can’t leave their own company.");
  refresh();
  redirect("/onboarding");
}
