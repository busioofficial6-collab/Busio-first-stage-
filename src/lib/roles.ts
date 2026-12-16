// UI mirror of the database rules. The database (RLS) is the real enforcement.
export const ROLES = ["owner", "admin", "manager", "employee", "external"] as const;
export type Role = (typeof ROLES)[number];

export const LABELS = {
  "company.edit": "Edit company profile",
  "member.invite": "Invite employees",
  "member.invite_privileged": "Invite admins and managers",
  "member.change_role": "Change roles and teams",
  "member.remove": "Remove members",
  "team.manage": "Create teams",
  "audit.view": "View audit log",
  "project.manage": "Create and manage projects",
  "product.manage": "Create and manage products",
  "customer.manage": "Manage customers and support",
  "finance.manage": "View and manage finance",
  "hr.manage": "Run recruitment, reviews and leave approvals",
} as const;
export type Action = keyof typeof LABELS;

const MATRIX: Record<Action, readonly Role[]> = {
  "company.edit": ["owner", "admin"],
  "member.invite": ["owner", "admin", "manager"],
  "member.invite_privileged": ["owner", "admin"],
  "member.change_role": ["owner", "admin"],
  "member.remove": ["owner", "admin"],
  "team.manage": ["owner", "admin"],
  "audit.view": ["owner", "admin"],
  "project.manage": ["owner", "admin", "manager"],
  "product.manage": ["owner", "admin", "manager"],
  "customer.manage": ["owner", "admin", "manager", "employee"],
  "finance.manage": ["owner", "admin", "manager"],
  "hr.manage": ["owner", "admin", "manager"],
};

export const can = (role: Role, action: Action) => MATRIX[action].includes(role);
export const ACTION_LIST = Object.keys(LABELS) as Action[];
export const MATRIX_ROLES: Role[] = ["owner", "admin", "manager", "employee"];
