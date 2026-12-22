import { requireMembership } from "@/lib/auth";
import { leaveCompany, signOut, updateProfile } from "@/lib/actions";
import { ui, Flash } from "@/components/ui";

export const metadata = { title: "Settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership, name } = await requireMembership();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims as any)?.email as string | undefined;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-mut">Your account and your place in {membership.company.name}.</p>
      </div>
      <Flash error={sp.error} ok={sp.ok} />
      <div className="grid gap-4 lg:grid-cols-2">
        <form action={updateProfile} className={ui.card}>
          <div className={ui.ey}>Your profile</div>
          <label className="mt-3 block text-xs text-mut">Full name
            <input name="full_name" defaultValue={name === "there" ? "" : name} required className={`${ui.input} mt-1 w-full`} />
          </label>
          <p className="mt-3 text-xs text-mut">Email: {email ?? "Not available"}</p>
          <p className="text-xs capitalize text-mut">Role: {membership.role}</p>
          <button className={`${ui.pri} mt-4`}>Save profile</button>
        </form>
        <div className={ui.card}>
          <div className={ui.ey}>Session</div>
          <form action={signOut} className="mt-3"><button className={ui.btn}>Sign out</button></form>
          <div className={`${ui.ey} mt-6`}>Leave company</div>
          <p className="mt-1 text-xs text-mut">You will lose access to {membership.company.name}. An owner or admin would need to invite you again. Owners can’t leave.</p>
          <form action={leaveCompany} className="mt-3" data-confirm="You will lose access to this company. Leave anyway?"><button className={ui.danger}>Leave company</button></form>
        </div>
      </div>
    </div>
  );
}
