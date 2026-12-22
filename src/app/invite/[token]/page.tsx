import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptInvite } from "@/lib/actions";
import { ui } from "@/components/ui";
import AuthShell from "@/components/auth-shell";

export const metadata = { title: "You’re invited" };

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/login?mode=signup&next=${encodeURIComponent(`/invite/${token}`)}`);

  return (
    <AuthShell title="You’ve been invited" sub="Accept to join the company on Busio. Use the same email address the invitation was sent to.">
      <form action={acceptInvite}>
        <input type="hidden" name="token" value={token} />
        <button className={`${ui.pri} w-full`}>Accept invitation</button>
      </form>
    </AuthShell>
  );
}
