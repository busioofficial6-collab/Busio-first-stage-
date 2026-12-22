"use client";
import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = D.Title;
export const DialogDescription = D.Description;

export function DialogContent({
  className, children, side = "center", ...props
}: React.ComponentPropsWithoutRef<typeof D.Content> & { side?: "center" | "bottom" }) {
  return (
    <D.Portal>
      <D.Overlay className="dlg-overlay fixed inset-0 z-50 bg-black/50" />
      <D.Content
        className={cn(
          "dlg-content fixed z-50 border border-line bg-sf text-ink shadow-2xl outline-none",
          side === "bottom"
            ? "dlg-sheet inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            : "left-1/2 top-1/2 max-h-[85vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-2xl p-5",
          className,
        )}
        {...props}
      >
        {children}
        <D.Close aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-mut hover:bg-bg">
          <X className="h-4 w-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
