import Shell from "@/components/shell";
import { requireMembership } from "@/lib/auth";
import { loadOps, loadWorkspace, opsAttention } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, membership, name } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const ops = await loadOps(supabase, membership.company.id);
  const attention = [...ws.attention, ...opsAttention(ws, ops, membership.role)].map(({ title, cta, href }) => ({ title, cta, href }));
  const done = ws.steps.filter((s: any) => s[1]).length;
  return (
    <Shell company={membership.company.name} name={name} role={membership.role} attention={attention} setup={{ done, total: ws.steps.length }}>
      {children}
    </Shell>
  );
}
