export const ui = {
  card: "rounded-xl border border-line bg-sf p-4",
  input: "h-9 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-ac",
  btn: "h-9 rounded-lg border border-line bg-sf px-3 text-sm font-medium hover:border-mut",
  pri: "h-9 rounded-lg bg-ac px-4 text-sm font-medium text-white",
  danger: "h-9 rounded-lg border border-line bg-sf px-3 text-sm font-medium text-red-500 hover:border-red-500",
  ey: "text-[10.5px] font-medium uppercase tracking-[.12em] text-mut",
  tag: "rounded-full bg-ac/10 px-2.5 py-0.5 text-[11px] font-medium text-ac",
};

export function Flash({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return (
    <p role="status" className={`mb-4 rounded-lg px-3 py-2 text-sm ${error ? "bg-red-500/10 text-red-500" : "bg-ok/10 text-ok"}`}>
      {error ?? ok}
    </p>
  );
}

export const STATUS: Record<string, string> = {
  planning: "Planning", active: "Active", on_hold: "On hold", completed: "Completed",
  todo: "To do", doing: "In progress", done: "Done",
  in_development: "In development", launched: "Launched", retired: "Retired",
  lead: "Lead", inactive: "Inactive", open: "Open", in_progress: "In progress", resolved: "Resolved",
  low: "Low", normal: "Normal", high: "High", one_off: "One-off", subscription: "Subscription",
  cancelled: "Cancelled", refunded: "Refunded",
  draft: "Draft", sent: "Sent", paid: "Paid", void: "Void", overdue: "Overdue",
  pending: "Pending", approved: "Approved", rejected: "Rejected",
  applied: "Applied", screening: "Screening", interview: "Interview", offer: "Offer", hired: "Hired", closed: "Closed",
  annual: "Annual leave", sick: "Sick leave", unpaid: "Unpaid leave", other: "Other",
  monthly: "Monthly", yearly: "Yearly",
};
export const INVOICE_STATUS = ["draft", "sent", "paid", "void"];
export const LEAVE_TYPE = ["annual", "sick", "unpaid", "other"];
export const STAGES = ["applied", "screening", "interview", "offer", "hired", "rejected"];
export const EXPENSE_CATS = ["Software", "Salaries", "Marketing", "Travel", "Equipment", "Office", "Contractors", "Other"];
export const CUSTOMER_STATUS = ["lead", "active", "inactive"];
export const TICKET_STATUS = ["open", "in_progress", "resolved"];
export const PRIORITY = ["low", "normal", "high"];
export const PURCHASE_KIND = ["one_off", "subscription"];
export const PURCHASE_STATUS = ["active", "cancelled", "refunded"];
export const PROJECT_STATUS = ["planning", "active", "on_hold", "completed"];
export const TASK_STATUS = ["todo", "doing", "done"];
export const PRODUCT_STATUS = ["in_development", "launched", "retired"];
export const CURRENCIES = ["USD", "NGN", "ZAR", "ZWG", "KES", "GHS", "GBP", "EUR"];
