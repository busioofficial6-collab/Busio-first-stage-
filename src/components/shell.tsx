"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/lib/actions";
import Nia from "@/components/nia";

const NAV = [["/dashboard", "Dashboard"], ["/projects", "Projects"], ["/products", "Products"], ["/customers", "Customers"], ["/finance", "Finance"], ["/people", "Workforce"], ["/hr", "HR"], ["/messages", "Messages"], ["/calendar", "Calendar"], ["/company", "Company setup"], ["/settings", "Settings"]];
const SOON = [["business", "Business services", "Phase 5"]];

export default function Shell({ company, name, role, children }: { company: string; name: string; role: string; children: React.ReactNode }) {
  const path = usePathname();
  const [nia, setNia] = useState(false);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setNia(true); }
      if (e.key === "Escape") setNia(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const item = (href: string, label: string, tag?: string) => (
    <Link key={href} href={href} className={`flex items-center justify-between whitespace-nowrap rounded-lg px-3 py-2 text-sm ${path.startsWith(href) ? "bg-white/10 font-medium text-white" : "hover:bg-white/5"}`}>
      {label}
      {tag && <span className="ml-2 rounded-full border border-white/25 px-2 text-[10px]">{tag}</span>}
    </Link>
  );

  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_1fr]">
      <aside className="flex items-center gap-1 overflow-x-auto bg-nav p-3 text-slate-300 md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:overflow-y-auto md:p-4">
        <div className="hidden items-center gap-2.5 px-2 pb-4 md:flex">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-ac font-bold text-white">B</div>
          <div><b className="tracking-widest text-white">BUSIO</b><div className="text-[9px] tracking-[.14em] text-slate-500">HEADQUARTERS</div></div>
        </div>
        {NAV.map(([h, l]) => item(h, l))}
        <div className="hidden px-3 pt-4 text-[10.5px] uppercase tracking-[.12em] text-slate-500 md:block">Coming next</div>
        {SOON.map(([s, l, t]) => item(`/soon/${s}`, l, t))}
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center gap-3 border-b border-line bg-sf px-4 py-3 md:px-7">
          <div className="mr-auto">
            <div className="text-[10.5px] font-medium uppercase tracking-[.12em] text-mut">Workspace</div>
            <b className="text-sm">{company}</b>
          </div>
          <span className="rounded-full border border-line px-3 py-1 text-xs font-medium capitalize">{role} lens</span>
          <button onClick={() => setNia(true)} className="h-9 rounded-full bg-ac px-4 text-sm font-medium text-white">Nia</button>
          <div className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-nav text-[11px] font-semibold text-white">{name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span className="hidden text-xs font-medium sm:block">{name}</span>
          </div>
          <form action={signOut}><button className="h-9 rounded-lg border border-line px-3 text-sm">Sign out</button></form>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-16 md:p-7">{children}</main>
      </div>
      <Nia open={nia} onClose={() => setNia(false)} />
    </div>
  );
}
