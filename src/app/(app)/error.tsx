"use client";
import { AlertTriangle } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-line bg-sf p-8 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-500/10 text-red-500"><AlertTriangle className="h-7 w-7" /></div>
      <h1 className="mt-4 text-xl font-semibold">Something went wrong</h1>
      <p className="mt-1 text-sm text-mut">This page couldn’t load. Try again, and if it keeps happening, send the reference below to your developer.</p>
      {error.digest && <p className="mt-2 text-xs text-mut">Reference: {error.digest}</p>}
      <button onClick={reset} className="mt-5 h-10 rounded-lg bg-ac px-4 text-sm font-medium text-white hover:brightness-110">Try again</button>
    </div>
  );
}
