import { notFound } from "next/navigation";
import { ui } from "@/components/ui";

const SOON: Record<string, [string, string, string]> = {
  projects: ["Projects", "Phase 2", "Create projects, assign managers and track progress in one workspace."],
  products: ["Products", "Phase 2", "Register what you sell and see its customers and revenue next to the project that built it."],
  customers: ["Customers", "Phase 2", "Customer records, purchases and support, linked to your products."],
  finance: ["Finance", "Phase 4", "Revenue, expenses and budgets alongside projects and products."],
};

export default async function Soon({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = SOON[slug];
  if (!s) notFound();
  return (
    <div className={`${ui.card} max-w-xl`}>
      <span className="rounded-full bg-wn/10 px-3 py-1 text-xs font-medium text-wn">Planned for {s[1]}</span>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">{s[0]}</h1>
      <p className="mt-1 text-sm text-mut">{s[2]}</p>
      <p className="mt-3 text-sm text-mut">Phase 1 ships first so people, roles and company data are solid before this is built on top.</p>
    </div>
  );
}
