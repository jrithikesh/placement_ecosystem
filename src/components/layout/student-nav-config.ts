import type { LucideIcon } from "lucide-react";
import {
  BrainCircuit,
  BriefcaseBusiness,
  Code2,
  Dna,
  FolderGit2,
  LayoutDashboard,
  Mic,
  ShieldAlert,
  Swords,
  Target,
  UserCircle,
} from "lucide-react";

export interface StudentNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  summary: string;
  readyInStage2?: boolean;
}

export const STUDENT_NAV_ITEMS: StudentNavItem[] = [
  {
    label: "Dashboard",
    href: "/student/dashboard",
    icon: LayoutDashboard,
    summary: "Overview of placement readiness and activity across modules.",
    readyInStage2: true,
  },
  {
    label: "My Profile",
    href: "/student/profile",
    icon: UserCircle,
    summary: "Academic details, target roles, links, and technical skills.",
  },
  {
    label: "DSA Tracker",
    href: "/student/dsa",
    icon: Code2,
    summary: "Topic-wise problem solving logs, difficulty split, and revision notes.",
  },
  {
    label: "Projects",
    href: "/student/projects",
    icon: FolderGit2,
    summary: "Engineering portfolio, tech stacks, repositories, and deployments.",
  },
  {
    label: "Mock Interviews",
    href: "/student/interviews",
    icon: Mic,
    summary: "Technical, HR, and system design rubric scores and feedback.",
  },
  {
    label: "Aptitude",
    href: "/student/aptitude",
    icon: BrainCircuit,
    summary: "Quantitative, logical, verbal, and timed mixed test performance.",
  },
  {
    label: "Goals",
    href: "/student/goals",
    icon: Target,
    summary: "Semester preparation targets, deadlines, and milestone tracking.",
  },
  {
    label: "Career DNA",
    href: "/student/career-dna",
    icon: Dna,
    summary:
      "Evidence-based career profiling, role compatibility, gap analysis, and roadmap.",
  },
  {
    label: "Risk & Recovery",
    href: "/student/risk-recovery",
    icon: ShieldAlert,
    summary:
      "Proactive preparation risk diagnostics, priority interventions, and recovery roadmap.",
  },
  {
    label: "Interview Arena",
    href: "/student/interview-arena",
    icon: Swords,
    summary:
      "Interactive 5-round AI placement interview simulation with scoring and performance report.",
  },
  {
    label: "Opportunities",
    href: "/student/opportunities",
    icon: BriefcaseBusiness,
    summary:
      "Verified campus roles, eligibility previews, application submission, and status tracking.",
  },
];
