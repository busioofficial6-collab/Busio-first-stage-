import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Call at the top of any protected page or action. */
export const requireMembership = cache(async function requireMembership() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const userId = data.claims.sub as string;

  const [{ data: membership, error: mErr }, { data: profile }] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, role, company:companies(id, name, slug, industry, country, tagline)")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
  ]);
  if (mErr) redirect(`/onboarding?error=${encodeURIComponent("Could not load your company: " + mErr.message)}`);
  if (!membership) redirect("/onboarding");

  return {
    supabase,
    userId,
    membership: membership as any,
    name: ((profile as any)?.full_name as string) || "there",
  };
});
