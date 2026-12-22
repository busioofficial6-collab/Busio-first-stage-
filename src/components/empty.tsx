import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";

/** A friendly empty state with an optional call to action. */
export default function Empty({
  icon: Icon = Inbox, title, text, href, cta,
}: { icon?: LucideIcon; title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className="col-span-full flex flex-col items-center rounded-2xl border border-dashed border-line bg-sf/60 px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-ac/10 text-ac"><Icon className="h-7 w-7" aria-hidden="true" /></div>
      <h3 className="mt-3 text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-xs text-sm text-mut">{text}</p>}
      {href && cta && <Link href={href} className="mt-4 inline-flex h-10 items-center rounded-lg bg-ac px-4 text-sm font-medium text-white hover:brightness-110">{cta}</Link>}
    </div>
  );
}
