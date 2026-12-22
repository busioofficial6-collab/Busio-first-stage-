"use client";

/** Opens the Nia panel from anywhere, optionally sending a prompt straight away. */
export default function NiaButton({ prompt, send = false, className, children }: { prompt?: string; send?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent("busio:nia", { detail: { prompt, send } }))}>
      {children}
    </button>
  );
}
