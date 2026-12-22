"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, LogOut, MoreHorizontal, Home, FolderKanban, User, Search, Sparkles } from "lucide-react";
import { signOut } from "@/lib/actions";
import Nia from "@/components/nia";
import CommandPalette from "@/components/command-palette";
import { GROUPS } from "@/components/nav";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/kit/dialog";

type Att = { title: string; cta: string; href: string };
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

export default function Shell({
  company, name, role, attention, setup, children,
}: { company: string; name: string; role: string; attention: Att[]; setup: { done: number; total: number }; children: React.ReactNode }) {
  const path = usePathname();
  const [nia, setNia] = useState(false);
  const [niaInit, setNiaInit] = useState<{ text: string; send: boolean; n: number } | null>(null);
  const [pal, setPal] = useState(false);
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const onNia = (e: any) => { setNia(true); setNiaInit({ text: e.detail?.prompt ?? "", send: !!e.detail?.send, n: Date.now() }); };
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((v) => !v); } };
    window.addEventListener("busio:nia", onNia);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("busio:nia", onNia); window.removeEventListener("keydown", onKey); };
  }, []);
  useEffect(() => setMore(false), [path]);

  const active = (href: string) => path === href || path.startsWith(href + "/");
  const current = GROUPS.flatMap((g) => g.items).find((i) => active(i.href));
  const pct = Math.round((setup.done / Math.max(1, setup.total)) * 100);
  const openNia = (text = "") => { setNia(true); setNiaInit({ text, send: false, n: Date.now() }); };

  const link = (it: (typeof GROUPS)[number]["items"][number]) => (
    <Link key={it.href} href={it.href} aria-current={active(it.href) ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${active(it.href) ? "bg-white/10 font-semibold text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
      <it.icon className="h-[18px] w-[18px] flex-none" aria-hidden="true" />{it.label}
    </Link>
  );

  return (
    <div className="min-h-screen md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto bg-nav p-4 md:flex">
        <div className="flex items-center gap-3 px-2 pb-5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-ac font-bold text-white">B</div>
          <div className="min-w-0"><b className="block tracking-[.14em] text-white">BUSIO</b><span className="block truncate text-xs text-slate-400">{company}</span></div>
        </div>
        <nav className="flex flex-col gap-5" aria-label="Main">
          {GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col gap-0.5">
              <div className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[.14em] text-slate-500">{g.title}</div>
              {g.items.map(link)}
            </div>
          ))}
        </nav>
        <div className="mt-auto pt-6">
          <Link href="/company" className="block rounded-xl border border-white/10 p-3 hover:bg-white/5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[.14em] text-[#7fb0ff]">Setup progress</div>
            <div className="mt-1 text-sm font-semibold text-white">{setup.done} of {setup.total} steps done</div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-ac" style={{ width: `${pct}%` }} /></div>
          </Link>
          <div className="mt-3 flex items-center gap-3 px-1">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">{initials(name)}</span>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-white">{name}</div><div className="text-xs capitalize text-slate-400">{role}</div></div>
            <form action={signOut}><button aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /></button></form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-sf/90 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-ac font-bold text-white md:hidden">B</div>
            <div className="min-w-0">
              <div className="hidden text-[10.5px] font-semibold uppercase tracking-[.12em] text-mut md:block">Workspace</div>
              <div className="truncate text-sm font-semibold">{current?.label ?? company}</div>
            </div>
          </div>
          <form action="/search" className="relative hidden w-72 md:block" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mut" aria-hidden="true" />
            <input name="q" aria-label="Search workspace" placeholder="Search workspace" className="h-10 w-full rounded-full border border-line bg-bg pl-9 pr-14 text-sm outline-none focus:border-ac focus:ring-2 focus:ring-ac/20" />
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 text-[10px] text-mut">Ctrl K</kbd>
          </form>
          <button onClick={() => setPal(true)} aria-label="Search" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-sf md:hidden"><Search className="h-[18px] w-[18px]" /></button>
          <span className="hidden rounded-full border border-line bg-sf px-3 py-1.5 text-xs font-semibold capitalize lg:block">{role} lens</span>
          <button onClick={() => openNia()} className="hidden h-10 items-center gap-2 rounded-full bg-nia px-4 text-sm font-semibold text-white hover:brightness-110 md:flex"><Sparkles className="h-4 w-4" aria-hidden="true" />Ask Nia</button>
          <button onClick={() => setBell(true)} aria-label={`Notifications, ${attention.length} need attention`} className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-sf md:h-10 md:w-10">
            <Bell className="h-[18px] w-[18px]" />
            {attention.length > 0 && <span className="live-dot absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-sf bg-red-500" />}
          </button>
          <Link href="/settings" aria-label="Your settings" className="grid h-10 w-10 place-items-center rounded-full bg-nav text-xs font-semibold text-white">{initials(name)}</Link>
        </header>
        <main className="page-in mx-auto max-w-6xl px-4 pb-28 pt-6 md:px-8 md:pb-16">{children}</main>
      </div>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-sf/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <Link href="/dashboard" className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active("/dashboard") ? "text-ac" : "text-mut"}`}><Home className="h-5 w-5" aria-hidden="true" />Home</Link>
        <Link href="/projects" className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active("/projects") ? "text-ac" : "text-mut"}`}><FolderKanban className="h-5 w-5" aria-hidden="true" />Projects</Link>
        <button onClick={() => openNia()} className="flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-mut">
          <span className="-mt-7 grid h-14 w-14 place-items-center rounded-full border-4 border-bg bg-nia text-white shadow-lg"><Sparkles className="h-6 w-6" aria-hidden="true" /></span>Nia
        </button>
        <Link href="/customers" className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active("/customers") ? "text-ac" : "text-mut"}`}><User className="h-5 w-5" aria-hidden="true" />Customers</Link>
        <button onClick={() => setMore(true)} className="flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-mut"><MoreHorizontal className="h-5 w-5" aria-hidden="true" />More</button>
      </nav>

      <Dialog open={more} onOpenChange={setMore}>
        <DialogContent side="bottom">
          <DialogTitle className="text-lg font-semibold">All sections</DialogTitle>
          <DialogDescription className="sr-only">Every part of Busio.</DialogDescription>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {GROUPS.flatMap((g) => g.items).map((it) => (
              <Link key={it.href} href={it.href} className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border border-line p-2 text-xs font-medium ${active(it.href) ? "border-ac bg-ac/10 text-ac" : ""}`}>
                <it.icon className="h-5 w-5" aria-hidden="true" />{it.label}
              </Link>
            ))}
          </div>
          <form action={signOut} className="mt-4"><button className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium"><LogOut className="h-4 w-4" />Sign out</button></form>
        </DialogContent>
      </Dialog>

      <Dialog open={bell} onOpenChange={setBell}>
        <DialogContent>
          <DialogTitle className="text-lg font-semibold">Needs your attention</DialogTitle>
          <DialogDescription className="sr-only">Things that need action across the company.</DialogDescription>
          <div className="mt-3 space-y-2">
            {attention.map((a, k) => (
              <Link key={k} href={a.href} onClick={() => setBell(false)} className="flex items-center gap-3 rounded-xl bg-bg px-3 py-3 text-sm hover:outline hover:outline-ac">
                <span className="flex-1">{a.title}</span><span className="flex items-center gap-1 text-xs font-semibold text-ac">{a.cta}<ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            ))}
            {!attention.length && <p className="rounded-xl bg-bg px-3 py-6 text-center text-sm text-mut">You’re all caught up.</p>}
          </div>
        </DialogContent>
      </Dialog>

      <CommandPalette open={pal} onOpenChange={setPal} onAskNia={(q) => openNia(q)} />
      <Nia open={nia} onClose={() => setNia(false)} initial={niaInit} />
    </div>
  );
}
