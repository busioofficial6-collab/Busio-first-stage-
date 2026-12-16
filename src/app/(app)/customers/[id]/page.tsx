import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { addFeedback, addPurchase, addTicket, setPurchase, setTicket, updateCustomer } from "@/lib/actions";
import { revenueText } from "@/lib/utils";
import { ui, Flash, STATUS, CUSTOMER_STATUS, TICKET_STATUS, PRIORITY, PURCHASE_KIND, PURCHASE_STATUS, CURRENCIES } from "@/components/ui";

export default async function CustomerPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const c = ws.customers.find((x: any) => x.id === id);
  if (!c) notFound();

  const purchases = ws.purchases.filter((p: any) => p.customer_id === id);
  const tickets = ws.tickets.filter((t: any) => t.customer_id === id);
  const feedback = ws.feedback.filter((f: any) => f.customer_id === id);
  const prodName = (pid: string | null) => ws.products.find((x: any) => x.id === pid)?.name ?? "General";
  const prodOpts = ws.products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>);
  const people = ws.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>);

  return (
    <div className="space-y-4">
      <div>
        <Link href="/customers" className="text-sm text-ac">← All customers</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{c.name}</h1>
          <span className={ui.tag}>{STATUS[c.status]}</span>
        </div>
        <p className="text-sm text-mut">{[c.org, c.email, c.phone].filter(Boolean).join(" · ") || "No contact details yet"}</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      <form action={updateCustomer} className={ui.card}>
        <input type="hidden" name="id" value={c.id} />
        <div className={ui.ey}>Details</div>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <select name="status" defaultValue={c.status} className={ui.input}>{CUSTOMER_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
          <input name="segment" defaultValue={c.segment ?? ""} placeholder="Segment" className={ui.input} />
          <input name="email" type="email" defaultValue={c.email ?? ""} placeholder="Email" className={ui.input} />
          <input name="phone" defaultValue={c.phone ?? ""} placeholder="Phone" className={ui.input} />
          <input name="notes" defaultValue={c.notes ?? ""} placeholder="Notes" className={`${ui.input} md:col-span-3`} />
          <button className={ui.btn}>Save</button>
        </div>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={ui.card}>
          <div className={ui.ey}>Purchases · {revenueText(purchases.filter((p: any) => p.status === "active"))}</div>
          <form action={addPurchase} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="customer" value={c.id} />
            <select name="product" className={ui.input}><option value="">General</option>{prodOpts}</select>
            <input name="amount" type="number" min="0" step="0.01" required placeholder="Amount" className={`${ui.input} w-28`} />
            <select name="currency" className={ui.input}>{CURRENCIES.map((x) => <option key={x}>{x}</option>)}</select>
            <select name="kind" className={ui.input}>{PURCHASE_KIND.map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}</select>
            <select name="interval" aria-label="Billing interval" className={ui.input}><option value="monthly">Monthly (subscriptions)</option><option value="yearly">Yearly (subscriptions)</option></select>
            <button className={ui.pri}>Record</button>
          </form>
          <div className="mt-2 divide-y divide-line">
            {purchases.map((p: any) => (
              <form key={p.id} action={setPurchase} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="customer" value={c.id} />
                <div className="min-w-32 flex-1"><b>{p.currency} {Number(p.amount).toLocaleString()}</b>
                  <div className="text-xs text-mut">{prodName(p.product_id)} · {STATUS[p.kind]} · {p.purchased_at}</div></div>
                <select name="status" defaultValue={p.status} className={ui.input}>{PURCHASE_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
                <button className={ui.btn}>Save</button>
              </form>
            ))}
            {!purchases.length && <p className="py-2 text-sm text-mut">No purchases yet.</p>}
          </div>
        </div>

        <div className={ui.card}>
          <div className={ui.ey}>Support requests</div>
          <form action={addTicket} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="customer" value={c.id} />
            <input name="subject" required placeholder="Subject" className={`${ui.input} sm:col-span-2`} />
            <input name="details" placeholder="Details" className={`${ui.input} sm:col-span-2`} />
            <select name="product" className={ui.input}><option value="">General</option>{prodOpts}</select>
            <select name="priority" defaultValue="normal" className={ui.input}>{PRIORITY.map((p) => <option key={p} value={p}>{STATUS[p]}</option>)}</select>
            <select name="assignee" className={ui.input}><option value="">Unassigned</option>{people}</select>
            <button className={ui.pri}>Log request</button>
          </form>
          <div className="mt-2 divide-y divide-line">
            {tickets.map((t: any) => (
              <form key={t.id} action={setTicket} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                <input type="hidden" name="id" value={t.id} /><input type="hidden" name="customer" value={c.id} />
                <div className="min-w-32 flex-1"><b>{t.subject}</b>
                  <div className="text-xs text-mut">{STATUS[t.priority]} · {ws.memberName(t.assigned_to)} · {prodName(t.product_id)}</div></div>
                <select name="status" defaultValue={t.status} className={ui.input}>{TICKET_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
                <button className={ui.btn}>Save</button>
              </form>
            ))}
            {!tickets.length && <p className="py-2 text-sm text-mut">No support requests.</p>}
          </div>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.ey}>Feedback</div>
        <form action={addFeedback} className="mt-3 flex flex-wrap gap-2">
          <input type="hidden" name="customer" value={c.id} />
          <select name="product" className={ui.input}><option value="">General</option>{prodOpts}</select>
          <select name="rating" defaultValue="5" className={ui.input}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select>
          <input name="comment" placeholder="What did they say?" className={`${ui.input} min-w-48 flex-1`} />
          <button className={ui.pri}>Add</button>
        </form>
        <div className="mt-2 space-y-2">
          {feedback.map((f: any) => (
            <div key={f.id} className="rounded-lg bg-bg px-3 py-2 text-sm"><b>{f.rating}/5</b> · {prodName(f.product_id)}{f.comment ? ` · ${f.comment}` : ""}</div>
          ))}
          {!feedback.length && <p className="text-sm text-mut">No feedback yet.</p>}
        </div>
      </div>
    </div>
  );
}
