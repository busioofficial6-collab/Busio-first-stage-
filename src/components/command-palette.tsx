"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Sparkles, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/kit/dialog";
import { GROUPS } from "@/components/nav";

type Item = { label: string; hint: string; icon: LucideIcon; run: () => void };

export default function CommandPalette({ open, onOpenChange, onAskNia }: { open: boolean; onOpenChange: (o: boolean) => void; onAskNia: (q: string) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  useEffect(() => { if (open) { setQ(""); setI(0); } }, [open]);
  useEffect(() => setI(0), [q]);

  const go = (href: string) => { onOpenChange(false); router.push(href); };
  const items: Item[] = [
    ...(q.trim() ? [{ label: `Search for “${q.trim()}”`, hint: "Search", icon: Search, run: () => go(`/search?q=${encodeURIComponent(q.trim())}`) }] : []),
    { label: q.trim() ? `Ask Nia: ${q.trim()}` : "Ask Nia", hint: "Assistant", icon: Sparkles, run: () => { onOpenChange(false); onAskNia(q.trim()); } },
    ...GROUPS.flatMap((g) => g.items.map((it) => ({ label: it.label, hint: g.title, icon: it.icon, run: () => go(it.href) }))).filter((x) => x.label.toLowerCase().includes(q.trim().toLowerCase())),
  ];

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(v + 1, items.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); }
    if (e.key === "Enter") { e.preventDefault(); items[i]?.run(); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[20%] max-w-lg translate-y-0 p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">Search or jump to any page, or ask Nia.</DialogDescription>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 text-mut" aria-hidden="true" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search, jump to a page, or ask Nia" aria-label="Command palette" className="h-12 flex-1 bg-transparent text-sm outline-none" />
        </div>
        <ul className="max-h-80 overflow-auto p-2">
          {items.map((it, n) => (
            <li key={it.label + n}>
              <button onClick={it.run} onMouseEnter={() => setI(n)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${n === i ? "bg-ac/10 text-ac" : ""}`}>
                <it.icon className="h-4 w-4" aria-hidden="true" />
                <span className="flex-1 truncate">{it.label}</span>
                <span className="text-xs text-mut">{it.hint}</span>
              </button>
            </li>
          ))}
          {!items.length && <li className="px-3 py-6 text-center text-sm text-mut">Nothing matches.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
