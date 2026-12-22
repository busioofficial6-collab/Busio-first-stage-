import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace } from "@/lib/data";
import { ui } from "@/components/ui";
import Empty from "@/components/empty";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const l = q.toLowerCase();
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const ops = await loadOps(supabase, membership.company.id);
  const lead = ["owner", "admin", "manager"].includes(membership.role);
  const has = (...v: any[]) => !!l && v.some((x) => String(x ?? "").toLowerCase().includes(l));

  type R = { title: string; sub?: string; href: string };
  const sections: [string, R[]][] = [
    ["People", ws.members.filter((m: any) => has(m.name, m.role)).map((m: any) => ({ title: m.name, sub: m.role, href: "/people" }))],
    ["Teams", ws.teams.filter((t: any) => has(t.name)).map((t: any) => ({ title: t.name, href: "/people" }))],
    ["Projects", ws.projects.filter((p: any) => has(p.name, p.description, p.objective)).map((p: any) => ({ title: p.name, sub: p.status, href: `/projects/${p.id}` }))],
    ["Tasks", ws.tasks.filter((t: any) => has(t.title)).map((t: any) => ({ title: t.title, sub: t.status, href: `/projects/${t.project_id}` }))],
    ["Products", ws.products.filter((p: any) => has(p.name, p.description)).map((p: any) => ({ title: p.name, sub: `v${p.version}`, href: "/products" }))],
    ["Customers", ws.customers.filter((c: any) => has(c.name, c.email, c.org, c.segment)).map((c: any) => ({ title: c.name, sub: c.org ?? c.email, href: `/customers/${c.id}` }))],
    ...(lead ? ([
      ["Invoices", ops.invoices.filter((i: any) => has(i.number)).map((i: any) => ({ title: i.number, sub: i.status, href: `/finance/invoices/${i.id}` }))],
      ["Candidates", ops.candidates.filter((c: any) => has(c.name, c.email)).map((c: any) => ({ title: c.name, sub: c.stage, href: "/hr?tab=recruitment" }))],
    ] as [string, R[]][]) : []),
  ];
  const shown = sections.filter(([, r]) => r.length);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
        <p className="text-sm text-mut">Find people, projects, tasks, products, customers and more.</p>
      </div>
      <form action="/search" className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mut" aria-hidden="true" />
        <input name="q" defaultValue={q} autoFocus aria-label="Search" placeholder="What are you looking for?" className="h-12 w-full rounded-xl border border-line bg-sf pl-10 pr-4 text-sm outline-none focus:border-ac focus:ring-2 focus:ring-ac/20" />
      </form>
      {!q && <Empty icon={SearchIcon} title="Search your workspace" text="Type a name, project, customer or invoice number." />}
      {q && !shown.length && <Empty icon={SearchIcon} title={`Nothing found for “${q}”`} text="Check the spelling, or try a shorter word." />}
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map(([title, rows]) => (
          <div key={title} className={ui.card}>
            <div className={ui.ey}>{title} · {rows.length}</div>
            <div className="mt-2 divide-y divide-line">
              {rows.slice(0, 8).map((r, i) => (
                <Link key={i} href={r.href} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:text-ac">
                  <span className="truncate font-medium">{r.title}</span>{r.sub && <span className="text-xs capitalize text-mut">{r.sub}</span>}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
