"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  HelpCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type { RecruiterMatchExplanation } from "@/lib/ai/recruiter-match";
import type { CandidateDiscoverySummary } from "@/lib/recruiter/types";
import type { JobRow } from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CandidateDetailWorkspaceProps {
  candidateSummary: CandidateDiscoverySummary;
  jobs: JobRow[];
  selectedJobId: string | null;
}

export function CandidateDetailWorkspace({
  candidateSummary,
  jobs,
  selectedJobId,
}: CandidateDetailWorkspaceProps) {
  const router = useRouter();
  const [aiExplanation, setAiExplanation] =
    useState<RecruiterMatchExplanation | null>(null);
  const [explaining, setExplaining] = useState(false);

  const {
    candidate,
    demonstratedSkills,
    selfReportedSkills,
    dsaSummary,
    aptitudeSummary,
    interviewSummary,
    careerDna,
    jobMatch,
  } = candidateSummary;

  async function handleExplainMatch() {
    setExplaining(true);
    try {
      const qs = selectedJobId ? `?jobId=${selectedJobId}` : "";
      const res = await apiFetch<RecruiterMatchExplanation>(
        `/api/recruiter/candidates/${candidate.studentId}/explain${qs}`,
        { method: "POST" }
      );
      if (res.error || !res.data) {
        toast.error(
          res.error ?? "AI explanation unavailable right now."
        );
        return;
      }
      setAiExplanation(res.data);
      toast.success("AI match summary generated from deterministic evidence.");
    } finally {
      setExplaining(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={
            selectedJobId
              ? `/recruiter/candidates?jobId=${selectedJobId}`
              : "/recruiter/candidates"
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Candidate Discovery
        </Link>

        {jobs.length > 0 && (
          <div className="w-64">
            <Select
              value={selectedJobId ?? "none"}
              onValueChange={(value) => {
                if (value === "none") {
                  router.push(`/recruiter/candidates/${candidate.studentId}`);
                } else {
                  router.push(
                    `/recruiter/candidates/${candidate.studentId}?jobId=${value}`
                  );
                }
              }}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Compare against opening..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">General Profile View</SelectItem>
                {jobs.map((job) => (
                  <SelectItem key={job.id} value={job.id}>
                    Match: {job.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <ModuleHeader
        eyebrow={
          candidate.isAnonymized
            ? "Anonymized Consent Profile"
            : "Consent-Approved Candidate Dossier"
        }
        title={candidate.displayName}
        description={
          candidate.consent.shareEducation
            ? [
                candidate.department,
                candidate.graduationYear
                  ? `Class of ${candidate.graduationYear}`
                  : null,
                candidate.cgpa !== null
                  ? `CGPA ${candidate.cgpa.toFixed(2)}`
                  : null,
                candidate.targetRole
                  ? `Target: ${candidate.targetRole}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Education summary available"
            : "Academic metadata hidden per student consent settings."
        }
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={explaining}
            onClick={handleExplainMatch}
            className="gap-1.5"
          >
            {explaining ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#C58A55]" />
            )}
            Explain Match Factors
          </Button>
        }
      />

      {candidate.consent.shareProfileLinks &&
        (candidate.githubUrl || candidate.linkedinUrl || candidate.leetcodeUrl) && (
          <div className="flex flex-wrap gap-3 text-xs">
            {candidate.githubUrl && (
              <a
                href={candidate.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 hover:bg-secondary"
              >
                GitHub <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {candidate.linkedinUrl && (
              <a
                href={candidate.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 hover:bg-secondary"
              >
                LinkedIn <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {candidate.leetcodeUrl && (
              <a
                href={candidate.leetcodeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 hover:bg-secondary"
              >
                LeetCode <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

      {/* Optional AI Explanation */}
      {aiExplanation && (
        <Card className="border-[#C58A55]/50 bg-[#C58A55]/5">
          <CardHeader className="border-b border-border/60 pb-3">
            <CardTitle className="flex items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C58A55]" />
                AI Evidence Summary (Deterministic Scores Unchanged)
              </span>
              {aiExplanation.model && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  {aiExplanation.model}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 pt-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold text-foreground">Fit Overview</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {aiExplanation.fit_summary}
              </p>
            </div>
            <div>
              <p className="font-semibold text-foreground">
                Demonstrated Strengths
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {aiExplanation.verified_strengths}
              </p>
            </div>
            <div>
              <p className="font-semibold text-foreground">
                Gaps &amp; Unknown Criteria
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {aiExplanation.gaps_and_unknowns}
              </p>
            </div>
            <div>
              <p className="font-semibold text-foreground">
                Suggested Interview Focus
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {aiExplanation.interview_focus}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Job Matching Breakdown */}
      {jobMatch && (
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Deterministic Job Compatibility Breakdown
              </p>
              <CardTitle className="mt-0.5 text-base font-semibold">
                {jobMatch.jobTitle}
              </CardTitle>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-[#202923] text-[#F5F2EA]">
                Match Score:{" "}
                {jobMatch.matchScore !== null
                  ? `${jobMatch.matchScore}%`
                  : "Insufficient Evidence"}
              </Badge>
              <Badge variant="outline">
                Evidence Completeness: {jobMatch.evidenceCompleteness}%
              </Badge>
              <Badge variant="outline">
                Eligibility: {jobMatch.eligibilityStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-md border border-border/70 bg-secondary/20 p-3">
                <p className="text-xs font-semibold text-foreground">
                  Matched Required (Demonstrated)
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {jobMatch.matchedRequiredSkills.join(", ") || "None demonstrated"}
                </p>
              </div>
              <div className="rounded-md border border-border/70 bg-secondary/20 p-3">
                <p className="text-xs font-semibold text-foreground">
                  Self-Reported Required
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {jobMatch.selfReportedRequiredSkills.join(", ") || "None"}
                </p>
              </div>
              <div className="rounded-md border border-border/70 bg-secondary/20 p-3">
                <p className="text-xs font-semibold text-foreground">
                  Missing Required Skills
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {jobMatch.missingRequiredSkills.join(", ") || "None missing"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Why This Candidate Matches
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                  {jobMatch.matchReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Eligibility Verification
                </p>
                <ul className="mt-1.5 space-y-1.5 text-xs">
                  {jobMatch.eligibilityChecks.map((check) => (
                    <li
                      key={check.criterion}
                      className="flex items-center justify-between rounded-sm border border-border/60 px-2.5 py-1.5"
                    >
                      <span className="font-medium text-foreground">
                        {check.criterion}
                      </span>
                      <span className="text-muted-foreground">
                        {check.observedLabel} ({check.status})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Evidence Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              DSA Preparation Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <p className="text-2xl font-semibold text-foreground">
              {dsaSummary.totalSolved} solved
            </p>
            <p className="text-xs text-muted-foreground">
              {dsaSummary.totalAttempted} total attempts ·{" "}
              {dsaSummary.needsRevision} marked for revision
            </p>
            <p className="text-xs text-muted-foreground">
              Top topics:{" "}
              {dsaSummary.topTopics.join(", ") || "No solved topics yet"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Aptitude Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {!aptitudeSummary.shared ? (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <HelpCircle className="h-4 w-4 text-[#A9B7C7]" />
                Not shared by student consent
              </p>
            ) : (
              <>
                <p className="text-2xl font-semibold text-foreground">
                  {aptitudeSummary.averageAccuracy !== null
                    ? `${aptitudeSummary.averageAccuracy}%`
                    : "No Data"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Across {aptitudeSummary.totalTests} timed aptitude test(s)
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Interview Readiness Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {!interviewSummary.shared ? (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <HelpCircle className="h-4 w-4 text-[#A9B7C7]" />
                Not shared by student consent
              </p>
            ) : (
              <>
                <p className="text-2xl font-semibold text-foreground">
                  {interviewSummary.averageScore !== null
                    ? `${interviewSummary.averageScore}/100`
                    : "No Data"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Across {interviewSummary.totalInterviews} mock interview round(s)
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Technical Skills: Demonstrated vs Self-Reported */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle className="text-base font-semibold">
            Technical Skills Verification Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 pt-4 md:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Project-Demonstrated Technologies
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {demonstratedSkills.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No project technologies recorded.
                </p>
              ) : (
                demonstratedSkills.map((skill) => (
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
              Self-Reported Skills (No Matching Project Recorded Yet)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {selfReportedSkills.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  All listed skills are backed by projects or none listed.
                </p>
              ) : (
                selfReportedSkills.map((s) => (
                  <Badge
                    key={s.skillName}
                    variant="outline"
                    className="border-[#A9B7C7] bg-[#A9B7C7]/15 text-xs font-normal"
                  >
                    {s.skillName} · {s.proficiency}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Project Portfolio */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <FolderGit2 className="h-4 w-4 text-[#C58A55]" />
            Project Portfolio ({candidate.projects.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 md:grid-cols-2">
          {candidate.projects.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No projects submitted by this student yet.
            </p>
          ) : (
            candidate.projects.map((project) => (
              <div
                key={project.id}
                className="rounded-md border border-border bg-background/60 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {project.title}
                  </p>
                  <Badge variant="outline" className="text-[11px]">
                    {project.status}
                  </Badge>
                </div>
                {project.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-1">
                  {project.tech_stack.map((tech) => (
                    <Badge
                      key={tech}
                      variant="secondary"
                      className="text-[11px] font-normal"
                    >
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Career DNA Role Alignment */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle className="text-base font-semibold">
            Career DNA Role Compatibility (Evidence-Backed)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-3">
          {careerDna.topMatches.slice(0, 3).map((role) => (
            <div
              key={role.roleId}
              className="rounded-md border border-border/80 bg-secondary/15 p-3"
            >
              <p className="text-xs font-semibold text-foreground">
                {role.roleName}
              </p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {role.compatibilityScore}%
              </p>
              <p className="text-[11px] text-muted-foreground">
                Confidence: {role.confidenceLabel} ({role.evidenceConfidence}%)
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
