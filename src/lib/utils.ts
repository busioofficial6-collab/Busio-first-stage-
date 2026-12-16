import { headers } from "next/headers";

export async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export const initials = (n: string) =>
  n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

export function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} hours ago`;
  return `${Math.round(m / 1440)} days ago`;
}

export function revenueText(purchases: any[], empty = "No revenue yet") {
  const m: Record<string, number> = {};
  for (const p of purchases) m[p.currency] = (m[p.currency] ?? 0) + Number(p.amount);
  const e = Object.entries(m);
  return e.length ? e.map(([c, v]) => `${c} ${v.toLocaleString()}`).join(" · ") : empty;
}

export function dayLabel(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
