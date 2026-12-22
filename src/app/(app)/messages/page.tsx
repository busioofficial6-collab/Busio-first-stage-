import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import Discussion from "@/components/discussion";
import { ui, Flash } from "@/components/ui";

export const metadata = { title: "Messages" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ c?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);

  const channels = [
    { key: "company", label: "General", scope: "company" as const, id: null as string | null },
    ...ws.teams.map((t: any) => ({ key: `team:${t.id}`, label: `# ${t.name}`, scope: "team" as const, id: t.id as string | null })),
    ...ws.projects.map((p: any) => ({ key: `project:${p.id}`, label: `Project: ${p.name}`, scope: "project" as const, id: p.id as string | null })),
  ];
  const cur = channels.find((c) => c.key === sp.c) ?? channels[0];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Messages</h1>
        <p className="text-sm text-mut">Company, team and project conversations in one place. Refresh to see new messages.</p>
      </div>
      <Flash error={sp.error} />
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <nav className={`${ui.card} flex gap-1 overflow-x-auto md:flex-col`} aria-label="Channels">
          {channels.map((c) => (
            <Link key={c.key} href={`/messages?c=${encodeURIComponent(c.key)}`}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${c.key === cur.key ? "bg-ac/10 font-medium text-ac" : "hover:bg-bg"}`}>
              {c.label}
            </Link>
          ))}
        </nav>
        <Discussion supabase={supabase} companyId={membership.company.id} scope={cur.scope} scopeId={cur.id}
          back={`/messages?c=${encodeURIComponent(cur.key)}`} memberName={ws.memberName} title={cur.label} />
      </div>
    </div>
  );
}
