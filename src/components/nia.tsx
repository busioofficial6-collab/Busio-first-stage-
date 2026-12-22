"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { askNia, runNiaAction } from "@/lib/actions";

type Proposal = { tool: string; args: any; summary: string };
type Msg = { w: "u" | "n"; t: string; p?: Proposal; state?: "open" | "done" | "cancelled" };

export default function Nia({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: { text: string; send: boolean; n: number } | null }) {
  const [thread, setThread] = useState<Msg[]>([
    { w: "n", t: "Hi, I’m Nia. Ask me about your company, or tell me what to do. I’ll ask you to confirm before I change anything." },
  ]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"ai" | "basic" | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const lastInit = useRef(0);
  useEffect(() => { end.current?.scrollIntoView(); }, [thread, pending]);

  function send(t: string) {
    if (!t.trim()) return;
    const history = thread.filter((m) => !m.p).map((m) => ({ w: m.w, t: m.t }));
    setThread((x) => [...x, { w: "u", t }]);
    setText("");
    start(async () => {
      const r = await askNia(t, history);
      setMode(r.mode);
      setThread((x) => [...x, { w: "n", t: r.text, p: r.proposal, state: r.proposal ? "open" : undefined }]);
    });
  }

  function decide(i: number, yes: boolean) {
    const p = thread[i].p!;
    setThread((x) => x.map((m, j) => (j === i ? { ...m, state: yes ? "done" : "cancelled" } : m)));
    if (!yes) { setThread((x) => [...x, { w: "n", t: "Okay, I won’t do that." }]); return; }
    start(async () => {
      const r = await runNiaAction(p.tool, p.args);
      setThread((x) => [...x, { w: "n", t: r }]);
    });
  }

  useEffect(() => {
    if (!open || !initial || initial.n === lastInit.current) return;
    lastInit.current = initial.n;
    if (initial.text) { if (initial.send) send(initial.text); else setText(initial.text); }
  });

  if (!open) return null;
  const chip = "rounded-full border border-line px-3 py-1 text-xs";

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/40" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-line bg-sf" aria-label="Nia assistant">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-ac font-bold text-white">N</div>
          <div className="flex-1"><b>Nia</b><div className="text-xs text-mut">Company assistant{mode ? ` · ${mode === "ai" ? "AI mode" : "Basic mode"}` : ""}</div></div>
          <button className="h-9 rounded-lg border border-line px-3 text-sm" onClick={onClose}>Close</button>
        </div>
        <div className="flex flex-1 flex-col gap-2.5 overflow-auto p-4" aria-live="polite">
          {thread.map((m, i) => (
            <div key={i} className={`max-w-[90%] ${m.w === "n" ? "self-start" : "self-end"}`}>
              <div className={`whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-sm ${m.w === "n" ? "rounded-bl-sm bg-ac/10" : "rounded-br-sm bg-ac text-white"}`}>{m.t}</div>
              {m.p && (
                <div className="mt-2 rounded-xl border border-line bg-bg p-3 text-sm">
                  <div className="text-[10.5px] font-medium uppercase tracking-[.12em] text-mut">Proposed change</div>
                  <p className="mt-1">{m.p.summary}</p>
                  {m.state === "open" ? (
                    <div className="mt-2 flex gap-2">
                      <button disabled={pending} onClick={() => decide(i, true)} className="h-8 rounded-lg bg-ac px-3 text-xs font-medium text-white">Confirm</button>
                      <button disabled={pending} onClick={() => decide(i, false)} className="h-8 rounded-lg border border-line px-3 text-xs">Cancel</button>
                    </div>
                  ) : <p className="mt-1 text-xs text-mut">{m.state === "done" ? "Confirmed" : "Cancelled"}</p>}
                </div>
              )}
            </div>
          ))}
          {pending && <div className="text-sm text-mut">Nia is thinking…</div>}
          <div ref={end} />
        </div>
        <div className="flex flex-wrap gap-1.5 px-4 pb-2">
          <button className={chip} onClick={() => send("Summarize the company")}>Summarize the company</button>
          <button className={chip} onClick={() => send("What needs my attention?")}>What needs my attention?</button>
          <button className={chip} onClick={() => setText("Create a project called ")}>Create a project</button>
        </div>
        <form className="flex gap-2 p-4 pt-1" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask Nia anything" aria-label="Message Nia" maxLength={1000} className="h-10 flex-1 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-ac" />
          <button className="h-10 rounded-lg bg-ac px-4 text-sm font-medium text-white" disabled={pending}>Send</button>
        </form>
      </aside>
    </>
  );
}
