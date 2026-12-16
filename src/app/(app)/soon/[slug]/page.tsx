import { notFound } from "next/navigation";
import { ui } from "@/components/ui";

const SOON: Record<string, [string, string, string]> = {
  business: ["Business services", "Phase 5", "Business registration help, domains and hosting setup for new companies."],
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
