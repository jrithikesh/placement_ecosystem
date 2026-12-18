"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquarePlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type { ApplicationWithCandidateMatch } from "@/lib/recruiter/types";
import type {
  JobApplicationStatus,
  JobRow,
  RecruiterNoteRow,
} from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface JobDetailWorkspaceProps {
  job: JobRow;
  initialApplications: ApplicationWithCandidateMatch[];
}

const APPLICATION_STAGES: JobApplicationStatus[] = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Rejected",
];

export function JobDetailWorkspace({
  job,
  initialApplications,
}: JobDetailWorkspaceProps) {
  const router = useRouter();
  const [applications, setApplications] =
    useState<ApplicationWithCandidateMatch[]>(initialApplications);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [submittingNoteId, setSubmittingNoteId] = useState<string | null>(null);

  async function handleStatusChange(
    applicationId: string,
    status: JobApplicationStatus
  ) {
    setUpdatingId(applicationId);
    try {
      const res = await apiFetch<{ status: JobApplicationStatus }>(
        `/api/recruiter/applications/${applicationId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to update application status.");
        return;
      }
      setApplications((prev) =>
        prev.map((item) =>
          item.application.id === applicationId
            ? {
                ...item,
                application: { ...item.application, status: res.data!.status },
              }
            : item
        )
      );
      toast.success(`Candidate marked as ${status}.`);
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAddNote(applicationId: string) {
    const draft = (noteDrafts[applicationId] ?? "").trim();
    if (draft.length < 2) {
      toast.error("Enter a brief note before saving.");
      return;
    }
    setSubmittingNoteId(applicationId);
    try {
      const res = await apiFetch<RecruiterNoteRow>(
        `/api/recruiter/applications/${applicationId}/notes`,
        {
          method: "POST",
          body: JSON.stringify({ note: draft }),
        }
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to save note.");
        return;
      }
      setApplications((prev) =>
        prev.map((item) =>
          item.application.id === applicationId
            ? { ...item, notes: [res.data!, ...item.notes] }
            : item
        )
      );
      setNoteDrafts((prev) => ({ ...prev, [applicationId]: "" }));
      toast.success("Private recruiter note added.");
    } finally {
      setSubmittingNoteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Jobs &amp; Openings
        </Link>
      </div>

      <ModuleHeader
        eyebrow={`${job.employment_type} · ${job.work_mode} · ${job.location}`}
        title={job.title}
        description={job.description}
        action={
          <Button asChild size="sm" variant="outline">
            <Link href={`/recruiter/candidates?jobId=${job.id}`}>
              Search Discoverable Candidates
            </Link>
          </Button>
        }
      />

      {/* Role Criteria Strip */}
      <Card className="border-border bg-card">
        <CardContent className="flex flex-wrap items-center gap-4 p-4 text-xs">
          <span>
            <strong className="text-foreground">Status:</strong> {job.status}
          </span>
          <span>
            <strong className="text-foreground">Openings:</strong> {job.openings}
          </span>
          <span>
            <strong className="text-foreground">Required Skills:</strong>{" "}
            {job.required_skills.join(", ")}
          </span>
          {job.min_cgpa !== null && (
            <span>
              <strong className="text-foreground">Min CGPA:</strong>{" "}
              {job.min_cgpa}
            </span>
          )}
          {job.min_dsa_solved !== null && (
            <span>
              <strong className="text-foreground">Min DSA:</strong>{" "}
              {job.min_dsa_solved} solved
            </span>
          )}
          {job.min_aptitude_score !== null && (
            <span>
              <strong className="text-foreground">Min Aptitude:</strong>{" "}
              {job.min_aptitude_score}%
            </span>
          )}
        </CardContent>
      </Card>

      {/* Applicant Pipeline */}
      {applications.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <EmptyState
              icon={Users}
              title="No applications received yet"
              description="Once students apply from the Student Portal Opportunities board, deterministic skill & eligibility rankings will appear here."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map(({ application, candidate, jobMatch, notes }) => (
            <Card key={application.id} className="border-border bg-card">
              <CardHeader className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CardTitle className="text-base font-semibold">
                      <Link
                        href={`/recruiter/candidates/${candidate.candidate.studentId}?jobId=${job.id}`}
                        className="hover:underline"
                      >
                        {candidate.candidate.displayName}
                      </Link>
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className="border-[#202923]/30 bg-secondary/40 text-xs"
                    >
                      Match Score:{" "}
                      {jobMatch.matchScore !== null
                        ? `${jobMatch.matchScore}%`
                        : "Insufficient Evidence"}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Completeness: {jobMatch.evidenceCompleteness}%
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        jobMatch.eligibilityStatus === "Met"
                          ? "border-[#B7C7AE] bg-[#B7C7AE]/25 text-[#202923]"
                          : jobMatch.eligibilityStatus === "Unknown"
                            ? "border-[#A9B7C7] bg-[#A9B7C7]/20 text-[#202923]"
                            : "border-[#C58A55] bg-[#C58A55]/15 text-[#202923]"
                      }
                    >
                      Eligibility: {jobMatch.eligibilityStatus}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {candidate.candidate.department ?? "Academic details hidden"}
                    {candidate.candidate.graduationYear
                      ? ` · Class of ${candidate.candidate.graduationYear}`
                      : ""}
                    {candidate.candidate.cgpa !== null
                      ? ` · CGPA ${candidate.candidate.cgpa.toFixed(2)}`
                      : ""}
                    {` · Applied ${new Date(application.applied_at).toLocaleDateString()}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {APPLICATION_STAGES.map((stage) => (
                    <Button
                      key={stage}
                      type="button"
                      size="sm"
                      disabled={updatingId === application.id}
                      variant={
                        application.status === stage ? "default" : "outline"
                      }
                      className={
                        application.status === stage
                          ? "bg-[#202923] text-[#F5F2EA]"
                          : ""
                      }
                      onClick={() => handleStatusChange(application.id, stage)}
                    >
                      {stage}
                    </Button>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                {application.cover_note && (
                  <div className="rounded-md border border-border/70 bg-background/60 p-3 text-xs">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Applicant Cover Note
                    </p>
                    <p className="mt-1 leading-relaxed text-foreground">
                      {application.cover_note}
                    </p>
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-md border border-border/70 bg-secondary/15 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#556159]" />
                      Evidence Match Rationale
                    </p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {jobMatch.matchReasons.map((reason, idx) => (
                        <li key={idx}>• {reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-md border border-border/70 bg-secondary/15 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <HelpCircle className="h-3.5 w-3.5 text-[#C58A55]" />
                      Gaps &amp; Unknowns
                    </p>
                    {jobMatch.missingRequirements.length === 0 &&
                    jobMatch.unknownCriteria.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        All evaluated job skills and measurable criteria are
                        supported by recorded evidence.
                      </p>
                    ) : (
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {jobMatch.missingRequirements.map((gap, idx) => (
                          <li key={`gap-${idx}`}>• {gap}</li>
                        ))}
                        {jobMatch.unknownCriteria.map((unk, idx) => (
                          <li key={`unk-${idx}`}>• Unknown: {unk}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Private Internal Recruiter Notes */}
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <FileText className="h-3.5 w-3.5 text-[#202923]" />
                      Internal Recruiter Notes (Never Visible to Students)
                    </p>
                    <Link
                      href={`/recruiter/candidates/${candidate.candidate.studentId}?jobId=${job.id}`}
                      className="text-xs font-medium text-foreground underline underline-offset-4"
                    >
                      Open Full Candidate Dossier
                    </Link>
                  </div>

                  {notes.length > 0 && (
                    <ul className="space-y-1.5">
                      {notes.map((n) => (
                        <li
                          key={n.id}
                          className="flex items-start justify-between gap-2 rounded-sm border border-border/60 bg-background/70 px-3 py-2 text-xs"
                        >
                          <span className="text-foreground">{n.note}</span>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {new Date(n.created_at).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Textarea
                      rows={2}
                      value={noteDrafts[application.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [application.id]: e.target.value,
                        }))
                      }
                      placeholder="Add private evaluation note for your hiring team..."
                      className="text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submittingNoteId === application.id}
                      onClick={() => handleAddNote(application.id)}
                      className="shrink-0 gap-1.5 self-end"
                    >
                      {submittingNoteId === application.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                      )}
                      Save Note
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
