import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership } from "@/lib/auth";
import { invoiceTotal, loadOps, loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { setInvoiceStatus } from "@/lib/actions";
import { ui, Flash, STATUS, INVOICE_STATUS } from "@/components/ui";

export default async function InvoicePage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  if (!can(membership.role as Role, "finance.manage")) notFound();
  const cid = membership.company.id as string;
  const ws = await loadWorkspace(supabase, cid);
  const ops = await loadOps(supabase, cid);
  const inv = ops.invoices.find((x: any) => x.id === id);
  if (!inv) notFound();
  const items = ops.items.filter((i: any) => i.invoice_id === id);
  const customer = ws.customers.find((c: any) => c.id === inv.customer_id);
  const product = ws.products.find((p: any) => p.id === inv.product_id);
  const total = invoiceTotal(ops.items, id);

  return (
    <div className="space-y-4">
      <Link href="/finance/invoices" className="text-sm text-ac">← All invoices</Link>
      <Flash error={sp.error} ok={sp.ok} />
      <div className={`${ui.card} max-w-3xl p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-semibold tracking-tight">{membership.company.name}</h1><p className="text-sm text-mut">Invoice {inv.number}</p></div>
          <span className={ui.tag}>{STATUS[inv.status]}</span>
        </div>
        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div><div className={ui.ey}>Bill to</div><b>{customer?.name ?? "Customer"}</b><div className="text-mut">{[customer?.org, customer?.email].filter(Boolean).join(" · ")}</div></div>
          <div><div className={ui.ey}>Dates</div>Issued {inv.issue_date}<br />{inv.due_date ? `Due ${inv.due_date}` : "No due date"}</div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead><tr className="text-left text-xs text-mut"><th className="py-2 font-medium">Description</th><th className="font-medium">Qty</th><th className="font-medium">Unit price</th><th className="text-right font-medium">Amount</th></tr></thead>
            <tbody>
              {items.map((i: any) => (
                <tr key={i.id} className="border-t border-line"><td className="py-2">{i.description}</td><td>{Number(i.quantity)}</td><td>{Number(i.unit_price).toLocaleString()}</td><td className="text-right">{(Number(i.quantity) * Number(i.unit_price)).toLocaleString()}</td></tr>
              ))}
              <tr className="border-t border-line font-semibold"><td className="py-2" colSpan={3}>Total ({inv.currency})</td><td className="text-right">{total.toLocaleString()}</td></tr>
            </tbody>
          </table>
        </div>
        {product && <p className="mt-3 text-xs text-mut">Product: {product.name}</p>}
        {inv.notes && <p className="mt-2 text-sm">{inv.notes}</p>}
      </div>
      <form action={setInvoiceStatus} className={`${ui.card} flex max-w-3xl flex-wrap items-center gap-2`}>
        <input type="hidden" name="id" value={inv.id} />
        <span className="text-sm text-mut">Status</span>
        <select name="status" defaultValue={inv.status} className={ui.input}>{INVOICE_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
        <button className={ui.pri}>Save</button>
        <span className="text-xs text-mut">To keep a copy, use your browser’s menu to print this page or save it as a PDF.</span>
      </form>
    </div>
  );
}
