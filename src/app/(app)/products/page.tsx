import Link from "next/link";
import { Package } from "lucide-react";
import Empty from "@/components/empty";
import { requireMembership } from "@/lib/auth";
import { loadWorkspace } from "@/lib/data";
import { can, type Role } from "@/lib/roles";
import { createProduct, updateProduct } from "@/lib/actions";
import { Package } from "lucide-react";
import Empty from "@/components/empty";
import { revenueText } from "@/lib/utils";
import { ui, Flash, STATUS, PRODUCT_STATUS, CURRENCIES } from "@/components/ui";

export const metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireMembership();
  const ws = await loadWorkspace(supabase, membership.company.id);
  const canManage = can(membership.role as Role, "product.manage");
  const live = ws.products.filter((p: any) => p.status === "launched").length;
  const stat = (id: string) => {
    const ps = ws.purchases.filter((x: any) => x.product_id === id && x.status === "active");
    const rs = ws.feedback.filter((x: any) => x.product_id === id);
    return {
      customers: new Set(ps.map((x: any) => x.customer_id)).size,
      revenue: revenueText(ps),
      rating: rs.length ? (rs.reduce((a: number, x: any) => a + x.rating, 0) / rs.length).toFixed(1) : null,
      open: ws.tickets.filter((x: any) => x.product_id === id && x.status !== "resolved").length,
    };
  };
  const projectName = (id: string | null) => ws.projects.find((x: any) => x.id === id)?.name;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Products</h1>
        <p className="text-sm text-mut">{ws.products.length} registered · {live} live. What {membership.company.name} offers to customers.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />

      {canManage && (
        <form action={createProduct} className={ui.card}>
          <div className={ui.ey}>Register a product</div>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <input name="name" required placeholder="Product name" className={ui.input} />
            <input name="version" placeholder="Version (1.0)" className={ui.input} />
            <select name="status" className={ui.input}>{PRODUCT_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
            <input name="price" type="number" min="0" step="0.01" placeholder="Price" className={ui.input} />
            <select name="currency" className={ui.input}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            <select name="project" className={ui.input}>
              <option value="">Linked project (optional)</option>
              {ws.projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select name="manager" className={ui.input}>
              <option value="">Product manager (optional)</option>
              {ws.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <input name="description" placeholder="Short description" className={`${ui.input} md:col-span-2`} />
          </div>
          <button className={`${ui.pri} mt-3`}>Register product</button>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {ws.products.map((p: any) => (
          <div key={p.id} className={ui.card}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <b>{p.name}</b> <span className="text-xs text-mut">v{p.version}</span>
                <p className="text-sm text-mut">{p.description || "No description yet."}</p>
              </div>
              <span className={ui.tag}>{STATUS[p.status]}</span>
            </div>
            <div className="mt-2 text-xs text-mut">
              {p.price != null ? `${p.currency} ${Number(p.price).toLocaleString()} · ` : ""}
              Manager: {ws.memberName(p.manager_id)}
              {p.launched_at ? ` · launched ${p.launched_at}` : ""}
              {p.project_id && projectName(p.project_id) && <> · from <Link href={`/projects/${p.project_id}`} className="text-ac">{projectName(p.project_id)}</Link></>}
            </div>
            {(() => { const st = stat(p.id); return (
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-bg px-3 py-2"><div className="text-mut">Customers</div><b>{st.customers}</b></div>
                <div className="rounded-lg bg-bg px-3 py-2"><div className="text-mut">Revenue</div><b>{st.revenue}</b></div>
                <div className="rounded-lg bg-bg px-3 py-2"><div className="text-mut">Rating</div><b>{st.rating ? `${st.rating} / 5` : "None yet"}</b></div>
                <div className="rounded-lg bg-bg px-3 py-2"><div className="text-mut">Open requests</div><b>{st.open}</b></div>
              </div>); })()}
            {canManage && (
              <form action={updateProduct} className="mt-3 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={p.id} />
                <select name="status" defaultValue={p.status} className={ui.input}>{PRODUCT_STATUS.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select>
                <input name="version" defaultValue={p.version} aria-label="Version" className={`${ui.input} w-20`} />
                <input name="price" type="number" min="0" step="0.01" defaultValue={p.price ?? ""} aria-label="Price" className={`${ui.input} w-28`} />
                <button className={ui.btn}>Save</button>
              </form>
            )}
          </div>
        ))}
        {!ws.products.length && <Empty icon={Package} title="No products yet" text="Register a product, or launch a finished project as one." />}
      </div>
      <p className="text-xs text-mut">Customers, revenue and ratings come from the Customers module.</p>
    </div>
  );
}
