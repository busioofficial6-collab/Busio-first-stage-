import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createCompany } from "@/lib/actions";
import { ui, Flash } from "@/components/ui";

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { data: m } = await supabase.from("memberships").select("id").limit(1).maybeSingle();
  if (m) redirect("/dashboard");

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form action={createCompany} className="w-full max-w-sm">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-ac font-bold text-white">B</div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Create your headquarters</h1>
        <p className="mb-6 mt-1 text-sm text-mut">You’ll be the owner. You can invite your team next.</p>
        <Flash error={sp.error} />
        <label className="mb-3 block text-xs text-mut">Company name
          <input name="name" required minLength={2} className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="mb-3 block text-xs text-mut">Industry
          <input name="industry" placeholder="Software, retail, logistics…" className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="mb-5 block text-xs text-mut">Country
          <input name="country" className={`${ui.input} mt-1 w-full`} />
        </label>
        <button className={`${ui.pri} w-full`}>Create headquarters</button>
      </form>
    </main>
  );
}
