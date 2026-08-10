import {
  LayoutDashboard,
  Users,
  Settings,
  BarChart2,
  Dumbbell,
  FileText,
  Bell,
  UserCircle,
  CalendarDays,
  CreditCard,
  UserCheck,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: React.ElementType;
};

export const memberNav: NavItem[] = [
  { label: "Dashboard",     href: "/dashboard/member",              icon: LayoutDashboard },
  { label: "My Profile",    href: "/dashboard/member/profile",      icon: UserCircle },
  { label: "My Plan",       href: "/dashboard/member/plan",         icon: CreditCard },
  { label: "Schedule",      href: "/dashboard/member/schedule",     icon: CalendarDays },
  { label: "Notifications", href: "/dashboard/member/notifications",icon: Bell },
  { label: "Settings",      href: "/dashboard/member/settings",     icon: Settings },
];

export const gymOwnerNav: NavItem[] = [
  { label: "Dashboard",  href: "/dashboard/gym-owner",             icon: LayoutDashboard },
  { label: "My Profile", href: "/dashboard/gym-owner/profile",     icon: UserCircle },
  { label: "My Gym",     href: "/dashboard/gym-owner/gym",         icon: Dumbbell },
  { label: "Trainers",   href: "/dashboard/gym-owner/trainers",    icon: UserCheck },
  { label: "Members",    href: "/dashboard/gym-owner/members",     icon: Users },
  { label: "Plans",      href: "/dashboard/gym-owner/plans",       icon: CreditCard },
  { label: "Schedule",   href: "/dashboard/gym-owner/schedule",    icon: CalendarDays },
  { label: "Analytics",  href: "/dashboard/gym-owner/analytics",   icon: BarChart2 },
  { label: "Reports",    href: "/dashboard/gym-owner/reports",     icon: FileText },
  { label: "Equipment",  href: "/dashboard/gym-owner/equipment",   icon: Dumbbell },
  { label: "Settings",   href: "/dashboard/gym-owner/settings",    icon: Settings },
];


export const adminNav: NavItem[] = [
  { label: "Dashboard",   href: "/dashboard/admin",              icon: LayoutDashboard },
  { label: "My Profile",  href: "/dashboard/admin/profile",      icon: UserCircle },
  { label: "Members",     href: "/dashboard/admin/members",      icon: Users },
  { label: "Reports",     href: "/dashboard/admin/reports",      icon: FileText },

  { label: "Settings",    href: "/dashboard/admin/settings",     icon: Settings },
];


export const getNavByRole = (role: string): NavItem[] => {
  switch (role.toLowerCase()) {
    case "admin":
      return adminNav;

    case "gym_owner":
      return gymOwnerNav;

    default:
      return memberNav;
  }
};

export const getDashboardRoot = (role: string): string => {
  switch (role.toLowerCase()) {
    case "admin":
      return "/dashboard/admin";

    case "gym_owner":
      return "/dashboard/gym-owner";

    default:
      return "/dashboard/member";
  }
};