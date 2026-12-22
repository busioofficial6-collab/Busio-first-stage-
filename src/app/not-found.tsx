import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="max-w-sm">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ac/10 text-ac"><Compass className="h-7 w-7" /></div>
        <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-mut">It may have been moved, deleted, or you may not have access to it.</p>
        <Link href="/dashboard" className="mt-5 inline-flex h-10 items-center rounded-lg bg-ac px-4 text-sm font-medium text-white">Back to dashboard</Link>
      </div>
    </main>
  );
}
