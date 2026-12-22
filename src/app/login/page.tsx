import { signIn, signUp } from "@/lib/actions";
import { ui } from "@/components/ui";
import AuthShell from "@/components/auth-shell";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const signup = sp.mode === "signup";
  const next = sp.next ?? "/dashboard";
  return (
    <AuthShell title={signup ? "Create your account" : "Welcome back"} sub={signup ? "Start your company’s headquarters in a minute." : "Sign in to your company’s headquarters."}>
      <form action={signup ? signUp : signIn} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {signup && (
          <label className="block text-xs font-medium text-mut">Full name
            <input name="full_name" required autoComplete="name" className={`${ui.input} mt-1 w-full`} />
          </label>
        )}
        <label className="block text-xs font-medium text-mut">Email
          <input name="email" type="email" required autoComplete="email" className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="block text-xs font-medium text-mut">Password
          <input name="password" type="password" required minLength={6} autoComplete={signup ? "new-password" : "current-password"} className={`${ui.input} mt-1 w-full`} />
        </label>
        <button className={`${ui.pri} w-full`}>{signup ? "Create account" : "Sign in"}</button>
      </form>
      <p className="mt-5 text-center text-sm text-mut">
        {signup ? "Already have an account? " : "New to Busio? "}
        <a className="font-semibold text-ac" href={`/login?mode=${signup ? "signin" : "signup"}&next=${encodeURIComponent(next)}`}>{signup ? "Sign in" : "Create an account"}</a>
      </p>
    </AuthShell>
  );
}
