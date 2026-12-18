"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type { JobMatchResult } from "@/lib/recruiter/types";
import type { CompanyRow, JobApplicationRow, JobRow } from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface StudentOpportunityItem {
  job: JobRow;
  company: Pick<
    CompanyRow,
    "id" | "name" | "industry" | "website" | "description" | "verification_status"
  >;
  application: JobApplicationRow | null;
  matchPreview: JobMatchResult;
}

interface OpportunitiesWorkspaceProps {
  initialOpportunities: StudentOpportunityItem[];
}

export function OpportunitiesWorkspace({
  initialOpportunities,
}: OpportunitiesWorkspaceProps) {
  const router = useRouter();
  const [opportunities, setOpportunities] =
    useState<StudentOpportunityItem[]>(initialOpportunities);
  const [applyingItem, setApplyingItem] =
    useState<StudentOpportunityItem | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!applyingItem) return;

    setSubmitting(true);
    try {
      const res = await apiFetch<JobApplicationRow>("/api/student/applications", {
        method: "POST",
        body: JSON.stringify({
          job_id: applyingItem.job.id,
          cover_note: coverNote.trim() || null,
        }),
      });

      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to submit application.");
        return;
      }

      setOpportunities((prev) =>
        prev.map((item) =>
          item.job.id === applyingItem.job.id
            ? { ...item, application: res.data! }
            : item
        )
      );
      toast.success(`Applied to ${applyingItem.job.title}.`);
      setApplyingItem(null);
      setCoverNote("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  const submittedApplications = opportunities.filter(
    (o) => o.application !== null
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Verified Campus Hiring"
        title="Job & Internship Opportunities"
        description="Explore published openings from verified employers, preview your deterministic readiness, and track submitted application statuses."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/student/profile">Manage Recruiter Privacy Consent</Link>
          </Button>
        }
      />

      {submittedApplications.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle className="text-sm font-semibold">
              My Submitted Applications ({submittedApplications.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            {submittedApplications.map(({ job, company, application }) => (
              <div
                key={application!.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border/80 bg-background/60 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {job.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {company.name} · Applied{" "}
                    {new Date(application!.applied_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    application!.status === "Shortlisted"
                      ? "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]"
                      : application!.status === "Rejected"
                        ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : "border-[#C58A55] bg-[#C58A55]/15 text-[#202923]"
                  }
                >
                  {application!.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {opportunities.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="p-8">
            <EmptyState
              icon={BriefcaseBusiness}
              title="No published opportunities yet"
              description="Once verified campus employers publish roles or internships, they will appear here with personalized skill alignment."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {opportunities.map((item) => {
            const { job, company, application, matchPreview } = item;
            return (
              <Card key={job.id} className="border-border bg-card">
                <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg font-semibold">
                        {job.title}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {job.employment_type}
                      </Badge>
                      {application && (
                        <Badge className="bg-[#202923] text-[#F5F2EA]">
                          Status: {application.status}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Building2 className="h-3.5 w-3.5 text-[#C58A55]" />
                        {company.name} ({company.industry})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location} · {job.work_mode}
                      </span>
                      {job.application_deadline && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Deadline: {job.application_deadline}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="rounded-md border border-border bg-secondary/40 px-3 py-1.5 text-right">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        Your Fit
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {matchPreview.matchScore !== null
                          ? `${matchPreview.matchScore}%`
                          : "Build Evidence"}
                      </p>
                    </div>

                    {application ? (
                      <Button type="button" size="sm" variant="outline" disabled>
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-[#556159]" />
                        Applied
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setApplyingItem(item);
                          setCoverNote("");
                        }}
                        className="gap-1.5 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Apply Now
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {job.description}
                  </p>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Required Skills
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {job.required_skills.map((skill) => {
                          const isDemo =
                            matchPreview.matchedRequiredSkills.includes(skill);
                          const isSelf =
                            matchPreview.selfReportedRequiredSkills.includes(
                              skill
                            );
                          return (
                            <Badge
                              key={skill}
                              variant={isDemo ? "default" : "outline"}
                              className={
                                isDemo
                                  ? "bg-[#202923] text-[#F5F2EA]"
                                  : isSelf
                                    ? "border-[#C58A55] bg-[#C58A55]/15 text-[#202923]"
                                    : ""
                              }
                            >
                              {skill}
                              {isDemo
                                ? " (Demonstrated)"
                                : isSelf
                                  ? " (Self-Reported)"
                                  : ""}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-md border border-border/70 bg-secondary/15 p-3 text-xs">
                      <p className="font-semibold text-foreground">
                        Eligibility &amp; Preparation Alignment
                      </p>
                      <ul className="mt-1 space-y-1 text-muted-foreground">
                        {matchPreview.matchReasons.slice(0, 2).map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                        {matchPreview.missingRequirements
                          .slice(0, 2)
                          .map((gap, i) => (
                            <li key={`m-${i}`} className="text-[#202923]">
                              • Gap: {gap}
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(applyingItem)}
        onOpenChange={(open) => {
          if (!open) setApplyingItem(null);
        }}
      >
        <DialogContent className="bg-[#F5F2EA] text-[#202923]">
          <DialogHeader>
            <DialogTitle>
              Apply for {applyingItem?.job.title}
            </DialogTitle>
            <DialogDescription>
              {applyingItem?.company.name} will receive your consent-scoped
              skills, projects, DSA summary, and application note (personal email
              and private Risk &amp; Recovery data remain excluded).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitApplication} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="apply-cover-note">
                Short Application Note (optional)
              </Label>
              <Textarea
                id="apply-cover-note"
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Highlight relevant projects or problem-solving work for this role..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApplyingItem(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Application"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
