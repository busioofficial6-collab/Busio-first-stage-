"use client";
import * as React from "react";
import * as T from "@radix-ui/react-tabs";
import { cn } from "@/lib/cn";

export const Tabs = T.Root;
export const TabsContent = T.Content;

export function TabsList({ className, ...props }: React.ComponentPropsWithoutRef<typeof T.List>) {
  return <T.List className={cn("mb-4 flex flex-wrap gap-2", className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: React.ComponentPropsWithoutRef<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "rounded-full border border-line bg-sf px-4 py-2 text-sm font-medium text-mut transition hover:text-ink data-[state=active]:border-nav data-[state=active]:bg-nav data-[state=active]:text-white max-md:min-h-11",
        className,
      )}
      {...props}
    />
  );
}
