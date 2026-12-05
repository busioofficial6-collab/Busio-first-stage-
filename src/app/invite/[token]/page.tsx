import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptInvite } from "@/lib/actions";
import { ui, Flash } from "@/components/ui";

export default async function Invite({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/login?mode=signup&next=${encodeURIComponent(`/invite/${token}`)}`);

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form action={acceptInvite} className="w-full max-w-sm">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-ac font-bold text-white">B</div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">You’ve been invited</h1>
        <p className="mb-6 mt-1 text-sm text-mut">
          Accept to join the company on Busio. You must be signed in with the email address the invitation was sent to.
        </p>
        <Flash error={sp.error} />
        <input type="hidden" name="token" value={token} />
        <button className={`${ui.pri} w-full`}>Accept invitation</button>
      </form>
    </main>
  );
}
