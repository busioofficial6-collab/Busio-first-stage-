import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { invoiceTotal, loadOps, loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { createInvoice } from "@/lib/actions";
import { ui, Flash, STATUS, CURRENCIES } from "@/components/ui";

export default async function Invoices({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  if (!can(membership.role as Role, "finance.manage"))
    return <div className={`${ui.card} max-w-xl`}><b>Invoices</b><p className="mt-1 text-sm text-mut">Invoices are available to owners, admins and managers.</p></div>;
  const cid = membership.company.id as string;
  const ws = await loadWorkspace(supabase, cid);
  const ops = await loadOps(supabase, cid);
  const today = new Date().toISOString().slice(0, 10);
  const cust = (id: string) => ws.customers.find((c: any) => c.id === id)?.name ?? "Customer";

  return (
    <div className="space-y-4">
      <div>
        <Link href="/finance" className="text-sm text-ac">← Finance</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Invoices</h1>
        <p className="text-sm text-mut">Marking an invoice as paid records the sale, so revenue appears on the customer, the product and the dashboard.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      <form action={createInvoice} className={ui.card}>
        <div className={ui.ey}>New invoice</div>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <select name="customer" required className={ui.input}><option value="">Customer</option>{ws.customers.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select name="product" className={ui.input}><option value="">Product (optional)</option>{ws.products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <select name="currency" className={ui.input}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="due" type="date" aria-label="Due date" className={ui.input} />
          {[1, 2, 3].map((n) => (
            <div key={n} className="grid gap-2 md:col-span-4 md:grid-cols-[1fr_90px_140px]">
              <input name={`d${n}`} placeholder={`Line ${n} description`} className={ui.input} />
              <input name={`q${n}`} type="number" min="0.01" step="0.01" defaultValue="1" aria-label={`Line ${n} quantity`} className={ui.input} />
              <input name={`p${n}`} type="number" min="0" step="0.01" placeholder="Unit price" className={ui.input} />
            </div>
          ))}
          <input name="notes" placeholder="Notes (optional)" className={`${ui.input} md:col-span-3`} />
          <button className={ui.pri}>Create invoice</button>
        </div>
        {!ws.customers.length && <p className="mt-2 text-xs text-mut">Add a customer first on the Customers page.</p>}
      </form>

      <div className={ui.card}>
        <div className={ui.ey}>All invoices</div>
        <div className="mt-2 divide-y divide-line">
          {ops.invoices.map((i: any) => {
            const late = i.status === "sent" && i.due_date && i.due_date < today;
            return (
              <Link key={i.id} href={`/finance/invoices/${i.id}`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:text-ac">
                <b className="w-24">{i.number}</b>
                <span className="min-w-32 flex-1">{cust(i.customer_id)}<span className="block text-xs text-mut">{i.due_date ? `Due ${i.due_date}` : "No due date"}</span></span>
                <b>{i.currency} {invoiceTotal(ops.items, i.id).toLocaleString()}</b>
                <span className={ui.tag}>{late ? STATUS.overdue : STATUS[i.status]}</span>
              </Link>
            );
          })}
          {!ops.invoices.length && <p className="py-2 text-sm text-mut">No invoices yet.</p>}
        </div>
      </div>
    </div>
  );
}
