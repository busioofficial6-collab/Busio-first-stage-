import { FolderKanban, Lock, Sparkles } from "lucide-react";

/** Split-screen frame for sign-in, sign-up, onboarding and invitations. */
export default function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#0a1226] via-[#0f2250] to-[#17306b] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <svg viewBox="0 0 400 600" className="pointer-events-none absolute inset-y-0 right-0 h-full w-4/5 opacity-30" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <g fill="#0a1226" stroke="#4f6fc0"><path d="M30 600V300l90-30v330zM150 600V120l100-20v500zM280 600V230l120-30v400z" /></g>
        </svg>
        <div className="relative flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-ac font-bold">B</div><b className="tracking-[.16em]">BUSIO</b></div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">The digital headquarters for every business.</h2>
          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            <li className="flex items-start gap-3"><FolderKanban className="mt-0.5 h-5 w-5 flex-none text-[#7fb0ff]" />Turn projects into products, and products into revenue, in one place.</li>
            <li className="flex items-start gap-3"><Sparkles className="mt-0.5 h-5 w-5 flex-none text-[#b7a4ff]" />Nia, your AI assistant, answers questions and does the busywork.</li>
            <li className="flex items-start gap-3"><Lock className="mt-0.5 h-5 w-5 flex-none text-[#7fe0b8]" />Every company’s data is kept separate and protected by roles.</li>
          </ul>
        </div>
        <p className="relative text-xs text-slate-400">Your business. One headquarters.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="page-in w-full max-w-sm">
          <div className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-ac font-bold text-white lg:hidden">B</div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-mut">{sub}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
