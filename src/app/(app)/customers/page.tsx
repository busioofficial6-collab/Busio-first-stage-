import Link from "next/link";
import { Users } from "lucide-react";
import Empty from "@/components/empty";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { createCustomer } from "@/lib/actions";
import { Users } from "lucide-react";
import Empty from "@/components/empty";
import { revenueText } from "@/lib/utils";
import { ui, Flash, STATUS, CUSTOMER_STATUS } from "@/components/ui";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const canManage = can(membership.role as Role, "customer.manage");
  const q = (sp.q ?? "").toLowerCase();
  const list = ws.customers.filter((c: any) => `${c.name} ${c.email ?? ""} ${c.org ?? ""} ${c.segment ?? ""}`.toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Customers</h1>
        <p className="text-sm text-mut">{ws.customers.length} customers · {revenueText(ws.purchases.filter((p: any) => p.status === "active"))}</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      {canManage && (
        <form action={createCustomer} className={ui.card}>
          <div className={ui.ey}>Add a customer</div>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <input name="name" required placeholder="Name" className={ui.input} />
            <input name="email" type="email" placeholder="Email" className={ui.input} />
            <input name="phone" placeholder="Phone" className={ui.input} />
            <input name="org" placeholder="Organisation" className={ui.input} />
            <input name="segment" placeholder="Segment (e.g. Retail)" className={ui.input} />
            <select name="status" className={ui.input}>{CUSTOMER_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
          </div>
          <button className={`${ui.pri} mt-3`}>Add customer</button>
        </form>
      )}

      <form method="get" className="flex gap-2">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search customers" aria-label="Search customers" className={`${ui.input} w-full max-w-xs`} />
        <button className={ui.btn}>Search</button>
      </form>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c: any) => {
          const ps = ws.purchases.filter((p: any) => p.customer_id === c.id && p.status === "active");
          const open = ws.tickets.filter((t: any) => t.customer_id === c.id && t.status !== "resolved").length;
          return (
            <Link key={c.id} href={`/customers/${c.id}`} className={`${ui.card} block hover:border-ac`}>
              <div className="flex items-start justify-between gap-2">
                <b>{c.name}</b><span className={ui.tag}>{STATUS[c.status]}</span>
              </div>
              <p className="mt-1 text-sm text-mut">{c.org || c.email || "No details yet"}</p>
              <div className="mt-2 flex justify-between text-xs text-mut">
                <span>{ps.length ? revenueText(ps) : "No purchases"}</span>
                <span>{open ? `${open} open request${open > 1 ? "s" : ""}` : c.segment ?? ""}</span>
              </div>
            </Link>
          );
        })}
        {!list.length && <Empty icon={Users} title={ws.customers.length ? "No customers match that search" : "No customers yet"} text={ws.customers.length ? "Try a shorter word." : "Add your first customer above to start tracking purchases and support."} />}
      </div>
    </div>
  );
}
