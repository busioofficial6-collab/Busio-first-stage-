export const ui = {
  card: "rounded-2xl border border-line bg-sf p-4 shadow-[0_1px_2px_rgba(13,27,46,.04)]",
  input: "h-10 max-md:h-11 rounded-lg border border-line bg-bg px-3 text-sm outline-none transition focus:border-ac focus:ring-2 focus:ring-ac/20",
  btn: "h-10 max-md:h-11 rounded-lg border border-line bg-sf px-3.5 text-sm font-medium transition hover:bg-bg",
  pri: "h-10 max-md:h-11 rounded-lg bg-ac px-4 text-sm font-medium text-white transition hover:brightness-110",
  danger: "h-10 max-md:h-11 rounded-lg border border-line bg-sf px-3.5 text-sm font-medium text-red-500 transition hover:border-red-500",
  ey: "text-[10.5px] font-semibold uppercase tracking-[.12em] text-mut",
  tag: "rounded-full bg-ac/10 px-2.5 py-0.5 text-[11px] font-semibold text-ac",
};

export function Flash(_: { error?: string; ok?: string }) {
  return null; // messages arrive as toasts (see GlobalUi)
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
