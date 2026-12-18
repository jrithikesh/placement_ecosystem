"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  EyeOff,
  Filter,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { CandidateDiscoverySummary } from "@/lib/recruiter/types";
import type { CompanyVerificationStatus, JobRow } from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CandidatesWorkspaceProps {
  verificationStatus: CompanyVerificationStatus;
  jobs: JobRow[];
  selectedJobId: string | null;
  initialCandidates: CandidateDiscoverySummary[];
}

export function CandidatesWorkspace({
  verificationStatus,
  jobs,
  selectedJobId,
  initialCandidates,
}: CandidatesWorkspaceProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [skillMode, setSkillMode] = useState<
    "all" | "demonstrated_only" | "has_projects"
  >("all");
  const [minDsa, setMinDsa] = useState("");
  const [minAptitude, setMinAptitude] = useState("");
  const [minInterview, setMinInterview] = useState("");
  const [careerDnaRoleFilter, setCareerDnaRoleFilter] = useState("all");

  const isVerified = verificationStatus === "Verified";

  const roleFilterOptions = useMemo(() => {
    const names = new Set<string>();
    for (const c of initialCandidates) {
      if (c.topCareerDnaRole?.roleName) {
        names.add(c.topCareerDnaRole.roleName);
      }
    }
    return Array.from(names).sort();
  }, [initialCandidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minDsaNum = minDsa.trim() ? Number.parseInt(minDsa, 10) : null;
    const minAptNum = minAptitude.trim()
      ? Number.parseInt(minAptitude, 10)
      : null;
    const minIntNum = minInterview.trim()
      ? Number.parseInt(minInterview, 10)
      : null;

    const result = initialCandidates.filter((item) => {
      if (q) {
        const haystack = [
          item.candidate.displayName,
          item.candidate.department ?? "",
          item.candidate.targetRole ?? "",
          ...item.demonstratedSkills,
          ...item.selfReportedSkills.map((s) => s.skillName),
          ...item.candidate.projects.map((p) => p.title),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (skillMode === "demonstrated_only") {
        if (q) {
          const matchedDemo = item.demonstratedSkills.some((s) =>
            s.toLowerCase().includes(q)
          );
          if (!matchedDemo) return false;
        } else if (item.demonstratedSkills.length === 0) {
          return false;
        }
      } else if (skillMode === "has_projects") {
        if (item.projectSummary.total === 0) return false;
      }

      if (minDsaNum !== null && !Number.isNaN(minDsaNum)) {
        if (item.dsaSummary.totalSolved < minDsaNum) return false;
      }

      if (minAptNum !== null && !Number.isNaN(minAptNum)) {
        if (
          !item.aptitudeSummary.shared ||
          item.aptitudeSummary.averageAccuracy === null ||
          item.aptitudeSummary.averageAccuracy < minAptNum
        ) {
          return false;
        }
      }

      if (minIntNum !== null && !Number.isNaN(minIntNum)) {
        if (
          !item.interviewSummary.shared ||
          item.interviewSummary.averageScore === null ||
          item.interviewSummary.averageScore < minIntNum
        ) {
          return false;
        }
      }

      if (careerDnaRoleFilter !== "all") {
        if (item.topCareerDnaRole?.roleName !== careerDnaRoleFilter) {
          return false;
        }
      }

      return true;
    });

    if (selectedJobId) {
      return [...result].sort(
        (a, b) => (b.jobMatch?.matchScore ?? -1) - (a.jobMatch?.matchScore ?? -1)
      );
    }

    return result;
  }, [
    initialCandidates,
    searchQuery,
    skillMode,
    minDsa,
    minAptitude,
    minInterview,
    careerDnaRoleFilter,
    selectedJobId,
  ]);

  function handleJobSelect(jobId: string) {
    if (jobId === "none") {
      router.push("/recruiter/candidates");
    } else {
      router.push(`/recruiter/candidates?jobId=${jobId}`);
    }
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Consent-Gated Talent Discovery"
        title="Candidate Evidence Search"
        description="Evaluate students strictly on project-demonstrated skills, DSA preparation, Career DNA readiness, and consent-approved summaries."
      />

      <div className="flex items-start gap-2.5 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 px-4 py-3 text-xs text-[#202923]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#202923]" />
        <p>
          <strong>Privacy &amp; Fair Ranking Policy:</strong> Only students who
          opted into recruiter discovery or applied to your roles appear here.
          Personal emails, private DSA notes, internal goals, and Placement Risk
          &amp; Recovery scores are strictly excluded.
        </p>
      </div>

      {!isVerified ? (
        <Card className="border-border bg-card">
          <CardContent className="p-8">
            <EmptyState
              icon={EyeOff}
              title="Candidate discovery requires company verification"
              description="Your employer account is currently pending verification. Verified employers receive access to consent-approved campus candidate profiles and role-matching."
              action={
                <Button asChild size="sm" variant="outline">
                  <Link href="/recruiter/onboarding">
                    Review Company Verification Status
                  </Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Filter Controls */}
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/70 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Filter className="h-4 w-4 text-[#C58A55]" />
                Search, Role Matching &amp; Evidence Filters
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cand-search">
                  Skill, Technology, Project, or Name
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="cand-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. TypeScript, PostgreSQL, CSE..."
                    className="pl-8"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Match Against Open Role</Label>
                <Select
                  value={selectedJobId ?? "none"}
                  onValueChange={handleJobSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="General discovery" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      General Discovery (No Specific Role)
                    </SelectItem>
                    {jobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.title} ({job.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Skill Evidence Requirement</Label>
                <Select
                  value={skillMode}
                  onValueChange={(v) =>
                    setSkillMode(
                      v as "all" | "demonstrated_only" | "has_projects"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      All (Demonstrated + Self-Reported)
                    </SelectItem>
                    <SelectItem value="demonstrated_only">
                      Project-Demonstrated Skills Only
                    </SelectItem>
                    <SelectItem value="has_projects">
                      Has Portfolio Projects
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-dsa">Min DSA Problems Solved</Label>
                <Input
                  id="filter-dsa"
                  type="number"
                  min={0}
                  value={minDsa}
                  onChange={(e) => setMinDsa(e.target.value)}
                  placeholder="e.g. 5"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-apt">Min Consented Aptitude %</Label>
                <Input
                  id="filter-apt"
                  type="number"
                  min={0}
                  max={100}
                  value={minAptitude}
                  onChange={(e) => setMinAptitude(e.target.value)}
                  placeholder="e.g. 70"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="filter-int">Min Interview</Label>
                  <Input
                    id="filter-int"
                    type="number"
                    min={0}
                    max={100}
                    value={minInterview}
                    onChange={(e) => setMinInterview(e.target.value)}
                    placeholder="e.g. 65"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Career DNA</Label>
                  <Select
                    value={careerDnaRoleFilter}
                    onValueChange={setCareerDnaRoleFilter}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      {roleFilterOptions.map((role) => (
                        <SelectItem key={role} value={role}>
                          {role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Results Count */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{filteredCandidates.length}</strong>{" "}
              consent-approved candidate{filteredCandidates.length === 1 ? "" : "s"}
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#202923]" />
                Project-Demonstrated Skill
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/20" />
                Self-Reported Skill
              </span>
            </div>
          </div>

          {filteredCandidates.length === 0 ? (
            <Card className="border-border bg-card">
              <CardContent className="p-6">
                <EmptyState
                  icon={Users}
                  title="No candidates match current criteria"
                  description="Broaden your filters or check back once students opt into recruiter discovery or apply to your published openings."
                />
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredCandidates.map((item) => {
                const detailHref = selectedJobId
                  ? `/recruiter/candidates/${item.candidate.studentId}?jobId=${selectedJobId}`
                  : `/recruiter/candidates/${item.candidate.studentId}`;

                return (
                  <Card key={item.candidate.studentId} className="border-border bg-card">
                    <CardContent className="space-y-4 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={detailHref}
                              className="text-base font-semibold text-foreground hover:underline"
                            >
                              {item.candidate.displayName}
                            </Link>
                            {item.candidate.isAnonymized && (
                              <Badge variant="outline" className="text-[11px]">
                                Identity Protected
                              </Badge>
                            )}
                            {item.topCareerDnaRole && (
                              <Badge
                                variant="secondary"
                                className="border border-border bg-secondary/60 text-xs font-normal"
                              >
                                Career DNA: {item.topCareerDnaRole.roleName} (
                                {item.topCareerDnaRole.compatibilityScore ?? 0}%)
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.candidate.consent.shareEducation
                              ? [
                                  item.candidate.department,
                                  item.candidate.graduationYear
                                    ? `Class of ${item.candidate.graduationYear}`
                                    : null,
                                  item.candidate.cgpa !== null
                                    ? `CGPA ${item.candidate.cgpa.toFixed(2)}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ") || "Education not provided"
                              : "Education details withheld by student consent"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.jobMatch && (
                            <div className="rounded-md border border-[#202923]/30 bg-[#202923] px-3 py-1.5 text-right text-[#F5F2EA]">
                              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A9B7C7]">
                                Job Match
                              </p>
                              <p className="text-sm font-semibold">
                                {item.jobMatch.matchScore !== null
                                  ? `${item.jobMatch.matchScore}%`
                                  : "Insufficient Data"}
                              </p>
                            </div>
                          )}
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                          >
                            <Link href={detailHref}>Inspect Profile</Link>
                          </Button>
                        </div>
                      </div>

                      {/* Demonstrated vs Self-Reported Skills */}
                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            Demonstrated in Projects ({item.demonstratedSkills.length})
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.demonstratedSkills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                No project technologies recorded yet
                              </span>
                            ) : (
                              item.demonstratedSkills.slice(0, 8).map((skill) => (
                                <Badge
                                  key={skill}
                                  className="bg-[#202923] text-xs font-normal text-[#F5F2EA]"
                                >
                                  <CheckCircle2 className="mr-1 h-3 w-3 text-[#B7C7AE]" />
                                  {skill}
                                </Badge>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            Self-Reported Skills ({item.selfReportedSkills.length})
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.selfReportedSkills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                None unverified
                              </span>
                            ) : (
                              item.selfReportedSkills.slice(0, 6).map((s) => (
                                <Badge
                                  key={s.skillName}
                                  variant="outline"
                                  className="border-[#A9B7C7] bg-[#A9B7C7]/15 text-xs font-normal text-[#202923]"
                                >
                                  {s.skillName} ({s.proficiency})
                                </Badge>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Quantitative Evidence Strip */}
                      <div className="grid grid-cols-2 gap-3 border-t border-border/70 pt-3 text-xs sm:grid-cols-4">
                        <div>
                          <p className="text-muted-foreground">DSA Evidence</p>
                          <p className="font-medium text-foreground">
                            {item.dsaSummary.totalSolved} solved /{" "}
                            {item.dsaSummary.totalAttempted} logged
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Projects</p>
                          <p className="font-medium text-foreground">
                            {item.projectSummary.completed} completed /{" "}
                            {item.projectSummary.total} total
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Aptitude</p>
                          <p className="font-medium text-foreground">
                            {!item.aptitudeSummary.shared
                              ? "Not shared"
                              : item.aptitudeSummary.averageAccuracy !== null
                                ? `${item.aptitudeSummary.averageAccuracy}% avg`
                                : "No tests"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Mock Interviews</p>
                          <p className="font-medium text-foreground">
                            {!item.interviewSummary.shared
                              ? "Not shared"
                              : item.interviewSummary.averageScore !== null
                                ? `${item.interviewSummary.averageScore}/100 avg`
                                : "No sessions"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
