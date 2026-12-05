import { signIn, signUp } from "@/lib/actions";
import { ui, Flash } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const signup = sp.mode === "signup";
  const next = sp.next ?? "/dashboard";
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form action={signup ? signUp : signIn} className="w-full max-w-sm">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-ac font-bold text-white">B</div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="mb-6 mt-1 text-sm text-mut">Your business. One headquarters.</p>
        <Flash error={sp.error} ok={sp.ok} />
        <input type="hidden" name="next" value={next} />
        {signup && (
          <label className="mb-3 block text-xs text-mut">Full name
            <input name="full_name" required autoComplete="name" className={`${ui.input} mt-1 w-full`} />
          </label>
        )}
        <label className="mb-3 block text-xs text-mut">Email
          <input name="email" type="email" required autoComplete="email" className={`${ui.input} mt-1 w-full`} />
        </label>
        <label className="mb-5 block text-xs text-mut">Password
          <input name="password" type="password" required minLength={6} autoComplete={signup ? "new-password" : "current-password"} className={`${ui.input} mt-1 w-full`} />
        </label>
        <button className={`${ui.pri} w-full`}>{signup ? "Create account" : "Sign in"}</button>
        <p className="mt-4 text-center text-sm text-mut">
          {signup ? "Already have an account? " : "New to Busio? "}
          <a className="font-medium text-ac" href={`/login?mode=${signup ? "signin" : "signup"}&next=${encodeURIComponent(next)}`}>
            {signup ? "Sign in" : "Create an account"}
          </a>
        </p>
      </form>
    </main>
  );
}
