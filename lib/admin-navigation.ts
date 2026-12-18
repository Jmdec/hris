// lib/nav-config.ts
import {
  Award,
  Banknote,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coins,
  FileCheck,
  FileSignature,
  FileText,
  Fingerprint,
  Flag,
  FolderUp,
  Gavel,
  Gift,
  GraduationCap,
  HandCoins,
  History,
  Home,
  Hourglass,
  IdCard,
  Inbox,
  Landmark,
  ListChecks,
  Plane,
  Route,
  ScrollText,
  Settings,
  Sunset,
  Timer,
  TrendingUp,
  UserSearch,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/* ============================================================================
 * TYPES
 * ========================================================================== */

export type NavAccess =
  /** Any signed-in user. No directory permission needed. */
  | "everyone"
  /** Superadmin only. */
  | "superadmin"
  /** HR/Admin only (plus the usual directory permission). */
  | "hr";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Omit for the default: visible when the user has the directory permission. */
  access?: NavAccess;
  /**
   * Show the item if the user has ANY of these directory permissions
   * (used by pages that combine several directories into tabs).
   */
  anyOf?: string[];
  /**
   * Page not built yet (standby). The item still shows in the sidebar, but
   * the sidebar should render it locked/disabled and not navigate.
   * Remove the flag once the page is ready.
   */
  standby?: boolean;
  /**
   * Reachable from somewhere else (e.g. a button on the Settings page), so it
   * is NOT shown in the sidebar. It stays in this config so its directory
   * permission, page title and access rules keep working.
   */
  hidden?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface NavGroup {
  key: string;
  title: string;
  icon: LucideIcon;
  /** Show each section title as a sub label inside the dropdown. */
  subLabels: boolean;
  sections: NavSection[];
}

/* ============================================================================
 * SIDEBAR STRUCTURE
 * Edit this one block to move, add or rename anything in the sidebar.
 * ========================================================================== */

const NAV_GROUP_CONFIG: NavGroup[] = [
  {
    key: "my_workspace",
    title: "My Workspace",
    icon: Home,
    subLabels: true,
    sections: [
      {
        // NOTE: keep this title as "Approvals". NAV_SECTIONS and
        // EMPLOYEE_NAV_SECTIONS below look it up by name.
        title: "Approvals",
        items: [
          // One inbox for Leave, Overtime/CTO, Travel Order and COE.
          // Department heads see it with any of these permissions.
          {
            href: "/admin/for-approval",
            label: "Approvals Inbox",
            icon: Inbox,
            anyOf: [
              "leave_requests",
              "timekeeping",
              "travel_orders",
              "clearance_form",
            ],
          },
          {
            href: "/admin/leave-request",
            label: "Leave Approvals",
            icon: ListChecks,
          },
        ],
      },
      {
        title: "My Requests",
        items: [
          { href: "/admin/my-leave", label: "My Leave", icon: CalendarRange },
          {
            href: "/admin/my-overtime",
            label: "My Overtime / CTO",
            icon: Hourglass,
          },
          { href: "/admin/my-coe", label: "My COE", icon: FileText },
          {
            href: "/admin/my-evaluation",
            label: "My Performance (IPCR)",
            icon: ClipboardCheck,
          },
          {
            href: "/admin/my-travel-orders",
            label: "My Travel Order / Locator Slip",
            icon: Route,
          },
        ],
      },
      {
        title: "My Employment",
        items: [
          {
            href: "/admin/my-milestones",
            label: "My Milestones",
            icon: Flag,
            access: "everyone",
          },
          {
            href: "/admin/my-leave-credits",
            label: "Leave Credits",
            icon: Plane,
            access: "everyone",
          },
          {
            href: "/admin/my-clearance",
            label: "My Clearance",
            icon: ClipboardCheck,
            access: "everyone",
            hidden: true,
          },
          {
            href: "/admin/my-profile",
            label: "My Profile",
            icon: IdCard,
            access: "everyone",
          },
        ],
      },
    ],
  },

  {
    // Key stays "company_tools" because NAV_SECTIONS below looks it up.
    // Only the visible title changed.
    key: "company_tools",
    title: "HR & Payroll",
    icon: Landmark,
    subLabels: true,
    sections: [
      {
        // NOTE: keep this title as "HR". buildNavGroups renames it to
        // "Department" for non-HR users.
        title: "HR",
        items: [
          // Folder is app/admin/masterfile
          { href: "/admin/masterfile", label: "PDS", icon: Users },
          {
            href: "/admin/employee-files",
            label: "201 Files",
            icon: FolderUp,
            access: "hr",
          },
          // Printable, built from appointments + position history.
          {
            href: "/admin/service-record",
            label: "Service Record",
            icon: ScrollText,
          },
          { href: "/admin/offices", label: "Offices", icon: Building2 },
          {
            href: "/admin/job-descriptions",
            label: "Job Descriptions",
            icon: Briefcase,
            access: "hr",
          },
          {
            href: "/admin/salary-schedule",
            label: "Salary Schedule",
            icon: Banknote,
          },
          {
            href: "/admin/plantilla",
            label: "Plantilla of Personnel",
            icon: ClipboardList,
          },
          // Recruitment, Selection and Placement. Uses the "careers"
          // permission (see NAV_DIRECTORY_BY_HREF).
          {
            href: "/admin/recruitment",
            label: "Recruitment (RSP)",
            icon: UserSearch,
            access: "hr",
          },
          {
            href: "/admin/step-increment",
            label: "Step Increment",
            icon: TrendingUp,
            access: "hr",
          },
          {
            href: "/admin/leave-types",
            label: "Leave Types",
            icon: CalendarRange,
          },
          // One page with two tabs (Tardiness + Leave Monitoring).
          // Visible if the user has either directory.
          {
            href: "/admin/attendance-monitoring",
            label: "Attendance Monitoring",
            icon: Clock,
            anyOf: ["tardiness", "leave_requests"],
          },
          {
            href: "/admin/overtime-cto",
            label: "Overtime / CTO",
            icon: Timer,
          },
          {
            href: "/admin/evaluation-monitoring",
            label: "Performance (SPMS / IPCR)",
            icon: Award,
          },
          {
            href: "/admin/learning-development",
            label: "Learning & Development",
            icon: GraduationCap,
          },
          {
            href: "/admin/disciplinary-cases",
            label: "Disciplinary Cases",
            icon: Gavel,
            access: "hr",
          },
          {
            href: "/admin/saln-monitoring",
            label: "SALN Monitoring",
            icon: FileSignature,
            access: "hr",
          },
          {
            href: "/admin/leave-credits",
            label: "Leave Credits",
            icon: CalendarClock,
          },
          {
            href: "/admin/coe-requests",
            label: "COE Requests",
            icon: FileCheck,
            access: "hr",
          },
          {
            href: "/admin/travel-orders",
            label: "Travel Order / Locator Slip",
            icon: Route,
          },
          {
            href: "/admin/retirement",
            label: "Retirement Processing",
            icon: Sunset,
            access: "hr",
          },
          {
            href: "/admin/reports",
            label: "Reports",
            icon: BarChart3,
            access: "hr",
          },
        ],
      },
      {
        title: "Payroll",
        items: [
          { href: "/admin/payroll", label: "Payroll", icon: Banknote },
          {
            href: "/admin/pay-components",
            label: "Allowances & Deductions",
            icon: Wallet,
          },
          {
            href: "/admin/timekeeping",
            label: "Timekeeping / DTR",
            icon: Fingerprint,
          },
          {
            href: "/admin/loans",
            label: "Loans",
            icon: Coins,
          },

          // href kept as /13thmonth so the existing route and the
          // "thirteenth_month_pay" permission still work.
          {
            href: "/admin/13thmonth",
            label: "Bonuses & Cash Gift",
            icon: Gift,
          },
          // href kept as /final-pay so the route and permission still work.
          {
            href: "/admin/final-pay",
            label: "Terminal Leave Benefits",
            icon: HandCoins,
          },
          // GSIS, PhilHealth, Pag-IBIG, BIR remittance lists.
          {
            href: "/admin/remittances",
            label: "Remittances",
            icon: Landmark,
          },
        ],
      },
      {
        title: "Office",
        items: [
          {
            href: "/admin/general-calendar",
            label: "General Calendar",
            icon: CalendarDays,
            access: "superadmin",
          },
        ],
      },
    ],
  },

  {
    // Not shown in the sidebar: every item below is hidden because Settings
    // already has its own link. Kept so directory permissions and page titles still work.
    key: "settings",
    title: "Settings",
    icon: Settings,
    subLabels: false,
    sections: [
      {
        title: "Settings",
        items: [
          // Opened from buttons on the Settings page (/admin/settings).
          {
            href: "/admin/audit-logs",
            label: "User Log",
            icon: History,
            hidden: true,
          },
        ],
      },
    ],
  },
];

/* ============================================================================
 * DIRECTORY PERMISSIONS
 * ========================================================================== */

export const NAV_DIRECTORY_BY_HREF: Record<string, string> = {
  "/admin/masterfile": "employee_masterfile",
  "/admin/tardiness": "tardiness",
  // The combined page keeps using the existing "tardiness" permission,
  // so current users' access does not break.
  "/admin/attendance-monitoring": "tardiness",
  "/admin/timekeeping": "timekeeping",
  "/admin/employee-clearance-form": "clearance_form",
  "/admin/leave-request": "leave_requests",
  "/admin/my-leave": "my_leave",
  "/admin/my-overtime": "my_overtime",
  "/admin/my-evaluation": "my_evaluation",
  "/admin/attendance": "ojt_attendance",
  "/admin/access-management": "user_access_management",
  "/admin/audit-logs": "system_audit_logs",
  "/admin/task-management": "task_management",
  "/admin/my-tasks": "my_tasks",
  // The inbox is shown via `anyOf` (see the item). This mapping only keeps it
  // in the permission list, deduped with Leave Approvals.
  "/admin/for-approval": "leave_requests",
  "/admin/coe-requests": "clearance_form",
  "/admin/my-coe": "my_coe",
  "/admin/payroll": "payroll",
  "/admin/evaluation-monitoring": "evaluations",
  "/admin/leave-credits": "leave_credits",
  "/admin/13thmonth": "thirteenth_month_pay",
  "/admin/final-pay": "final_pay",
  "/admin/employee-files": "employee_files",
  "/admin/service-record": "service_record",
  "/admin/travel-orders": "travel_orders",
  "/admin/my-travel-orders": "my_travel_orders",
  "/admin/remittances": "remittances",
  "/admin/loans": "loans",
  // New HR pages.
  "/admin/overtime-cto": "overtime_cto",
  "/admin/step-increment": "step_increment",
  // Recruitment reuses the existing "careers" permission.
  "/admin/recruitment": "careers",
  "/admin/learning-development": "learning_development",
  "/admin/disciplinary-cases": "disciplinary_cases",
  "/admin/retirement": "retirement",
  "/admin/reports": "reports",
  "/admin/saln-monitoring": "saln_monitoring",
};

export const hasDirectoryAccess = (keys: string[], directory: string) =>
  keys.includes(directory) || keys.includes("all_directory");

// Pages with no directory permission. Their visibility is controlled by
// `access` on the item (and by middleware.ts for the superadmin-only pages).
const NO_DIRECTORY_HREFS = new Set([
  "/admin/dashboard",
  "/admin/roadmap",
  "/admin/general-calendar",
  "/admin/my-milestones",
  "/admin/my-leave-credits",
  "/admin/my-clearance",
  "/admin/my-profile",
]);

// NOTE: /admin/job-descriptions is a sidebar item with access: "hr". With no
// mapping, its directory key falls back to "job_descriptions" (from the URL).
// If you want it open to every HR user without a separate permission, add it
// to NO_DIRECTORY_HREFS instead.

export function getDirectoryKeyForHref(rawHref: string): string | undefined {
  const href = rawHref.split("?")[0];
  if (href.endsWith("/dashboard") || NO_DIRECTORY_HREFS.has(href)) {
    return undefined;
  }
  return (
    NAV_DIRECTORY_BY_HREF[href] ||
    href.split("/").filter(Boolean).at(-1)?.replaceAll("-", "_")
  );
}

function getAdminNavigationDirectoryEntries() {
  const items = NAV_GROUP_CONFIG.flatMap((group) =>
    group.sections.flatMap((section) =>
      section.items.map((item) => ({
        href: item.href,
        label: item.label,
        module: section.title,
      })),
    ),
  );

  // Some pages share a directory key (e.g. Leave Monitoring and Leave
  // Approvals both use "leave_requests"), so list each directory only once.
  const seen = new Set<string>();
  return items.flatMap(({ href, label, module }) => {
    const key = getDirectoryKeyForHref(href);
    if (!key || seen.has(key)) return [];
    seen.add(key);
    return [{ key, label, module, href }];
  });
}

export function getAdminDirectoryEntries() {
  return getAdminNavigationDirectoryEntries().map(({ key, label, module }) => ({
    key,
    label,
    module,
  }));
}

export function getAdminDirectoryOptions() {
  return getAdminNavigationDirectoryEntries();
}

/* ============================================================================
 * BUILDING THE SIDEBAR
 * ========================================================================== */

function buildNavGroups(
  permissionKeys: string[],
  isSuperadmin: boolean,

  // Admin/HR = superadmin, or can EDIT leave_requests (or all_directory).
  // Everyone else (view + create only) is an employee.
  isAdminOrHr: boolean,
  includeHidden: boolean,
): NavGroup[] {
  // Don't trust the caller's flag alone (it defaults to true). A user only
  // counts as Admin/HR if they are superadmin, or the flag is true AND they
  // hold an HR-level directory (masterfile / leave monitoring / all access).
  const isHr =
    isSuperadmin ||
    (isAdminOrHr &&
      (hasDirectoryAccess(permissionKeys, "employee_masterfile") ||
        hasDirectoryAccess(permissionKeys, "leave_requests")));

  const canSee = (item: NavItem): boolean => {
    if (item.hidden && !includeHidden) return false;
    if (item.access === "superadmin") return isSuperadmin;
    if (item.access === "hr" && !isHr) return false;
    if (item.access === "everyone") return true;

    // Combined pages show if the user has ANY of the listed directories.
    if (item.anyOf) {
      return (
        isSuperadmin ||
        item.anyOf.some((key) => hasDirectoryAccess(permissionKeys, key))
      );
    }

    const directory = getDirectoryKeyForHref(item.href);
    return (
      !directory ||
      isSuperadmin ||
      hasDirectoryAccess(permissionKeys, directory)
    );
  };

  return NAV_GROUP_CONFIG.map((group) => ({
    ...group,
    sections: group.sections
      .map((section) => ({
        ...section,
        // A non-HR user (e.g. a department head) must not see a section
        // labelled "HR".
        title: section.title === "HR" && !isHr ? "Department" : section.title,
        items: section.items.filter(canSee),
      }))
      .filter((section) => section.items.length > 0),
  })).filter((group) => group.sections.length > 0);
}

/** Sidebar groups. Hidden items (e.g. User Log) are left out. */
export function getNavGroups(
  permissionKeys: string[],
  isSuperadmin: boolean,
  isAdminOrHr: boolean = true,
): NavGroup[] {
  return buildNavGroups(permissionKeys, isSuperadmin, isAdminOrHr, false);
}

/* ============================================================================
 * BACKWARD-COMPATIBLE EXPORTS
 * The old exports, now derived from NAV_GROUP_CONFIG so there is still only
 * one place to edit. Remove them once nothing imports them anymore.
 * ========================================================================== */

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUP_CONFIG.flatMap((group) =>
  group.sections.flatMap((section) => section.items),
);

const findNavItem = (href: string): NavItem | undefined =>
  ALL_NAV_ITEMS.find((item) => item.href === href);

/**
 * Dashboard, User Access, Activity Log, Roadmap, General Calendar.
 * NOTE: only Activity Log and General Calendar exist in NAV_GROUP_CONFIG, so
 * the other three are silently dropped. Add them to the config (or build
 * these items directly here) if anything still imports this export.
 */
export const ADMIN_NAV_ITEMS: NavItem[] = [
  "/admin/dashboard",
  "/admin/access-management",
  "/admin/audit-logs",
  "/admin/roadmap",
  "/admin/general-calendar",
]
  .map(findNavItem)
  .filter((item): item is NavItem => Boolean(item));

/** Admin-side sections (Approvals + everything under HR & Payroll). */
export const NAV_SECTIONS: NavSection[] = [
  ...NAV_GROUP_CONFIG.filter((group) => group.key === "my_workspace").flatMap(
    (group) =>
      group.sections.filter((section) => section.title === "Approvals"),
  ),
  ...NAV_GROUP_CONFIG.filter((group) => group.key === "company_tools").flatMap(
    (group) => group.sections,
  ),
];

/** Employee-side sections (My Workspace, without Home and Approvals). */
export const EMPLOYEE_NAV_SECTIONS: NavSection[] = NAV_GROUP_CONFIG.filter(
  (group) => group.key === "my_workspace",
)
  .flatMap((group) => group.sections)
  .filter(
    (section) => section.title !== "Home" && section.title !== "Approvals",
  );

// Flat list of authorized sections, INCLUDING hidden items (so page titles
// and similar lookups still find them). Kept for code that imports it.
export function getAuthorizedNavSections(
  permissionKeys: string[],
  isSuperadmin: boolean,
): NavSection[] {
  return buildNavGroups(permissionKeys, isSuperadmin, true, true).flatMap(
    (group) => group.sections,
  );
}
