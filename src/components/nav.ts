import { Briefcase, Building2, CalendarDays, FolderKanban, LayoutDashboard, MessageSquare, Package, Settings, User, Users, Wallet } from "lucide-react";

export const GROUPS = [
  { title: "Workspace", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/products", label: "Products", icon: Package },
    { href: "/customers", label: "Customers", icon: User },
    { href: "/finance", label: "Finance", icon: Wallet },
  ] },
  { title: "People", items: [
    { href: "/people", label: "Workforce", icon: Users },
    { href: "/hr", label: "HR", icon: Briefcase },
  ] },
  { title: "Collaborate", items: [
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/calendar", label: "Calendar", icon: CalendarDays },
  ] },
  { title: "Admin", items: [
    { href: "/company", label: "Company setup", icon: Building2 },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
];
