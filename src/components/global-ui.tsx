"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/kit/dialog";
import { Button } from "@/components/kit/button";

const clearBusy = () => document.querySelectorAll('[aria-busy="true"]').forEach((el) => el.removeAttribute("aria-busy"));

/**
 * Three app-wide behaviours, so every page gets them without changes:
 * 1. ?ok= and ?error= messages from server actions become toasts.
 * 2. Forms marked data-confirm ask "Are you sure?" first.
 * 3. Submitting a form shows a progress bar and a spinner on the button.
 */
export default function GlobalUi() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ form: HTMLFormElement; submitter: HTMLElement | null; text: string } | null>(null);
  const approved = useRef(new WeakSet<HTMLFormElement>());

  useEffect(() => {
    const ok = sp.get("ok"), err = sp.get("error");
    if (!ok && !err) return;
    if (ok) toast.success(ok);
    if (err) toast.error(err);
    const p = new URLSearchParams(sp.toString());
    p.delete("ok"); p.delete("error");
    const qs = p.toString();
    router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
  }, [sp, path, router]);

  useEffect(() => {
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (!(form instanceof HTMLFormElement)) return;
      const text = form.dataset.confirm;
      if (text && !approved.current.has(form)) {
        e.preventDefault();
        e.stopPropagation();
        setConfirm({ form, submitter: e.submitter as HTMLElement | null, text });
        return;
      }
      approved.current.delete(form);
      ((e.submitter as HTMLElement | null) ?? form.querySelector("button"))?.setAttribute("aria-busy", "true");
      setBusy(true);
    };
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);

  useEffect(() => { setBusy(false); clearBusy(); }, [path, sp]);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => { setBusy(false); clearBusy(); }, 12000);
    return () => clearTimeout(t);
  }, [busy]);

  function proceed() {
    if (!confirm) return;
    const { form, submitter } = confirm;
    approved.current.add(form);
    setConfirm(null);
    form.requestSubmit(submitter && (submitter as HTMLButtonElement).form === form ? submitter : undefined);
  }

  return (
    <>
      {busy && <div className="progress-bar fixed left-0 top-0 z-[60] h-0.5 w-full overflow-hidden bg-ac/20" role="progressbar" aria-label="Working"><div className="h-full w-1/3 bg-ac" /></div>}
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogTitle className="text-lg font-semibold">Are you sure?</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-mut">{confirm?.text}</DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="danger" onClick={proceed}>Yes, continue</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
