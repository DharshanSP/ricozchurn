import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Bell,
  BrainCircuit,
  Database,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldAlert,
  Target,
  UserCog,
  Users,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Monitor",
    items: [
      {
        title: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        description: "Customer health and churn risk at a glance",
      },
      {
        title: "Customers",
        href: "/customers",
        icon: Users,
        description: "Browse customer accounts and health profiles",
      },
      {
        title: "Churn Predictions",
        href: "/predictions",
        icon: BrainCircuit,
        description: "Review model predictions and explanations",
      },
      {
        title: "Risk Analysis",
        href: "/risk-analysis",
        icon: ShieldAlert,
        description: "Analyse churn patterns across segments",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        title: "Interventions",
        href: "/interventions",
        icon: Target,
        description: "Plan and track retention interventions",
      },
      {
        title: "Data Management",
        href: "/data-management",
        icon: Database,
        description: "Manage datasets, imports and data quality",
      },
      {
        title: "Model Monitoring",
        href: "/model-monitoring",
        icon: Activity,
        description: "Track model performance and data drift",
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        title: "Analytics & Reports",
        href: "/analytics",
        icon: BarChart3,
        description: "Build and export churn reports",
      },
      {
        title: "Alerts",
        href: "/alerts",
        icon: Bell,
        description: "Triage risk and system alerts",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "User Management",
        href: "/users",
        icon: UserCog,
        description: "Manage users, roles and permissions",
      },
      {
        title: "Audit Logs",
        href: "/audit-logs",
        icon: ScrollText,
        description: "Review platform activity history",
      },
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
        description: "Configure organisation and risk rules",
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export const DETAIL_PAGE_TITLES: Record<string, string> = {
  "/customers": "Customer Profile",
  "/predictions": "Prediction Details",
  "/interventions": "Intervention Details",
};

export function getPageTitle(pathname: string): string {
  const exact = ALL_NAV_ITEMS.find((item) => item.href === pathname);
  if (exact) return exact.title;

  const match = ALL_NAV_ITEMS.find((item) => pathname.startsWith(`${item.href}/`));
  if (match) return DETAIL_PAGE_TITLES[match.href] ?? match.title;

  return "Overview";
}

export function getPageTrail(pathname: string): { title: string; href: string }[] {
  const base = ALL_NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  if (!base) return [{ title: "Overview", href: "/dashboard" }];

  if (pathname === base.href) return [base];
  return [base, { title: DETAIL_PAGE_TITLES[base.href] ?? base.title, href: pathname }];
}
