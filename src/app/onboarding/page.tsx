import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createCompany } from "@/lib/actions";
import { ui } from "@/components/ui";
import AuthShell from "@/components/auth-shell";

export const metadata = { title: "Create your headquarters" };

export default async function Onboarding() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { data: m } = await supabase.from("memberships").select("id").limit(1).maybeSingle();
  if (m) redirect("/dashboard");

  return (
    <AuthShell title="Create your headquarters" sub="You’ll be the owner. You can invite your team next.">
      <form action={createCompany} className="space-y-4">
        <label className="block text-xs font-medium text-mut">Company name
          <input name="name" required minLength={2} className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="block text-xs font-medium text-mut">Industry
          <input name="industry" placeholder="Software, retail, logistics…" className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="block text-xs font-medium text-mut">Country
          <input name="country" className={`${ui.input} mt-1 w-full`} />
        </label>
        <button className={`${ui.pri} w-full`}>Create headquarters</button>
      </form>
    </AuthShell>
  );
}
