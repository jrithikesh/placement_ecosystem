import {
  Briefcase,
  Building2,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface RecruiterNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export const RECRUITER_NAV_ITEMS: RecruiterNavItem[] = [
  {
    label: "Dashboard",
    href: "/recruiter/dashboard",
    icon: LayoutDashboard,
    description: "Hiring pipeline and active openings",
  },
  {
    label: "Jobs & Openings",
    href: "/recruiter/jobs",
    icon: Briefcase,
    description: "Manage roles, deadlines, and applicants",
  },
  {
    label: "Candidate Discovery",
    href: "/recruiter/candidates",
    icon: Users,
    description: "Consent-gated evidence search and matching",
  },
  {
    label: "Company Profile",
    href: "/recruiter/onboarding",
    icon: Building2,
    description: "Verification status and company details",
  },
];
