import Shell from "@/components/shell";
import { requireMembership } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { membership, name } = await requireMembership();
  return (
    <Shell company={membership.company.name} name={name} role={membership.role}>
      {children}
    </Shell>
  );
}
