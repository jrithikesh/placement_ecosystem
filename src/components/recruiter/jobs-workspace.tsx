"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import {
  employmentTypeValues,
  jobStatusValues,
  workModeValues,
} from "@/lib/validators/recruiter";
import type {
  CompanyVerificationStatus,
  EmploymentType,
  JobRow,
  JobStatus,
  WorkMode,
} from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDeleteDialog } from "@/components/layout/confirm-delete-dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface JobWithCounts extends JobRow {
  applicationCount: number;
  shortlistedCount: number;
}

interface JobsWorkspaceProps {
  initialJobs: JobWithCounts[];
  verificationStatus: CompanyVerificationStatus;
}

interface JobFormState {
  title: string;
  description: string;
  employment_type: EmploymentType;
  required_skills_text: string;
  preferred_skills_text: string;
  eligibility_criteria: string;
  min_cgpa: string;
  min_aptitude_score: string;
  min_dsa_solved: string;
  application_deadline: string;
  location: string;
  work_mode: WorkMode;
  openings: string;
  status: JobStatus;
}

const EMPTY_FORM: JobFormState = {
  title: "",
  description: "",
  employment_type: "Full-Time",
  required_skills_text: "",
  preferred_skills_text: "",
  eligibility_criteria: "",
  min_cgpa: "",
  min_aptitude_score: "",
  min_dsa_solved: "",
  application_deadline: "",
  location: "",
  work_mode: "Hybrid",
  openings: "1",
  status: "Draft",
};

function parseSkillList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export function JobsWorkspace({
  initialJobs,
  verificationStatus,
}: JobsWorkspaceProps) {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobWithCounts[]>(initialJobs);
  const [statusFilter, setStatusFilter] = useState<JobStatus | "All">("All");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobWithCounts | null>(null);
  const [form, setForm] = useState<JobFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingJob, setDeletingJob] = useState<JobWithCounts | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isVerified = verificationStatus === "Verified";

  function openCreateDialog() {
    setEditingJob(null);
    setForm({
      ...EMPTY_FORM,
      status: isVerified ? "Published" : "Draft",
    });
    setDialogOpen(true);
  }

  function openEditDialog(job: JobWithCounts) {
    setEditingJob(job);
    setForm({
      title: job.title,
      description: job.description,
      employment_type: job.employment_type,
      required_skills_text: job.required_skills.join(", "),
      preferred_skills_text: job.preferred_skills.join(", "),
      eligibility_criteria: job.eligibility_criteria ?? "",
      min_cgpa: job.min_cgpa !== null ? String(job.min_cgpa) : "",
      min_aptitude_score:
        job.min_aptitude_score !== null ? String(job.min_aptitude_score) : "",
      min_dsa_solved:
        job.min_dsa_solved !== null ? String(job.min_dsa_solved) : "",
      application_deadline: job.application_deadline ?? "",
      location: job.location,
      work_mode: job.work_mode,
      openings: String(job.openings),
      status: job.status,
    });
    setDialogOpen(true);
  }

  async function handleSaveJob(e: React.FormEvent) {
    e.preventDefault();
    const requiredSkills = parseSkillList(form.required_skills_text);
    const preferredSkills = parseSkillList(form.preferred_skills_text);

    if (requiredSkills.length === 0) {
      toast.error("Provide at least one required technology or skill.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      employment_type: form.employment_type,
      required_skills: requiredSkills,
      preferred_skills: preferredSkills,
      eligibility_criteria: form.eligibility_criteria.trim() || null,
      min_cgpa: form.min_cgpa.trim() ? Number(form.min_cgpa) : null,
      min_aptitude_score: form.min_aptitude_score.trim()
        ? Number.parseInt(form.min_aptitude_score, 10)
        : null,
      min_dsa_solved: form.min_dsa_solved.trim()
        ? Number.parseInt(form.min_dsa_solved, 10)
        : null,
      application_deadline: form.application_deadline.trim() || null,
      location: form.location.trim(),
      work_mode: form.work_mode,
      openings: Number.parseInt(form.openings, 10) || 1,
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingJob) {
        const res = await apiFetch<JobRow>(`/api/recruiter/jobs/${editingJob.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        if (res.error || !res.data) {
          toast.error(res.error ?? "Failed to update job opening.");
          return;
        }
        setJobs((prev) =>
          prev.map((j) =>
            j.id === editingJob.id ? { ...j, ...res.data! } : j
          )
        );
        toast.success("Job opening updated.");
      } else {
        const res = await apiFetch<JobRow>("/api/recruiter/jobs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (res.error || !res.data) {
          toast.error(res.error ?? "Failed to create job opening.");
          return;
        }
        setJobs((prev) => [
          { ...res.data!, applicationCount: 0, shortlistedCount: 0 },
          ...prev,
        ]);
        toast.success("Job opening created.");
      }
      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusTransition(job: JobWithCounts, nextStatus: JobStatus) {
    if (nextStatus === "Published" && !isVerified) {
      toast.error(
        "Your company must be Verified before publishing live openings."
      );
      return;
    }

    const res = await apiFetch<JobRow>(`/api/recruiter/jobs/${job.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.error || !res.data) {
      toast.error(res.error ?? "Failed to change job status.");
      return;
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, ...res.data! } : j))
    );
    toast.success(`Role status set to ${nextStatus}.`);
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deletingJob) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{ deleted: boolean }>(
        `/api/recruiter/jobs/${deletingJob.id}`,
        { method: "DELETE" }
      );
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setJobs((prev) => prev.filter((j) => j.id !== deletingJob.id));
      toast.success("Job opening removed.");
      setDeletingJob(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const visibleJobs =
    statusFilter === "All"
      ? jobs
      : jobs.filter((j) => j.status === statusFilter);

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Campus Opportunities"
        title="Job & Internship Management"
        description="Define required technologies, aptitude/DSA bars, and track candidate pipelines for each opening."
        action={
          <Button
            type="button"
            onClick={openCreateDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Create Opportunity
          </Button>
        }
      />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["All", ...jobStatusValues] as const).map((status) => {
          const count =
            status === "All"
              ? jobs.length
              : jobs.filter((j) => j.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === status
                  ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              }`}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {visibleJobs.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <EmptyState
              icon={Briefcase}
              title="No matching job openings"
              description={
                jobs.length === 0
                  ? "Create your first role or internship opening to start evaluating matched candidates."
                  : "No openings match the selected status filter."
              }
              action={
                <Button
                  type="button"
                  onClick={openCreateDialog}
                  size="sm"
                  className="bg-[#202923] text-[#F5F2EA]"
                >
                  Create Opportunity
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {visibleJobs.map((job) => (
            <Card key={job.id} className="border-border bg-card">
              <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg font-semibold">
                      <Link
                        href={`/recruiter/jobs/${job.id}`}
                        className="hover:underline"
                      >
                        {job.title}
                      </Link>
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className={
                        job.status === "Published"
                          ? "border-[#B7C7AE] bg-[#B7C7AE]/25 text-[#202923]"
                          : job.status === "Closed"
                            ? "border-border bg-muted text-muted-foreground"
                            : "border-[#C58A55]/60 bg-[#C58A55]/15 text-[#202923]"
                      }
                    >
                      {job.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{job.employment_type}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location} ({job.work_mode})
                    </span>
                    <span>
                      {job.openings} opening{job.openings === 1 ? "" : "s"}
                    </span>
                    {job.application_deadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Deadline: {job.application_deadline}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {job.status !== "Published" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!isVerified}
                      onClick={() => handleStatusTransition(job, "Published")}
                    >
                      Publish
                    </Button>
                  )}
                  {job.status === "Published" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusTransition(job, "Closed")}
                    >
                      Close Role
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(job)}
                    aria-label={`Edit ${job.title}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDeletingJob(job)}
                    aria-label={`Delete ${job.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {job.description}
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Required Technologies
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {job.required_skills.map((skill) => (
                        <Badge
                          key={skill}
                          variant="secondary"
                          className="border border-border bg-secondary/50 text-xs font-normal"
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Preferred &amp; Benchmarks
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                      {job.preferred_skills.map((skill) => (
                        <Badge
                          key={skill}
                          variant="outline"
                          className="text-xs font-normal"
                        >
                          {skill}
                        </Badge>
                      ))}
                      {job.min_cgpa !== null && (
                        <span>Min CGPA: {job.min_cgpa}</span>
                      )}
                      {job.min_aptitude_score !== null && (
                        <span>· Min Aptitude: {job.min_aptitude_score}%</span>
                      )}
                      {job.min_dsa_solved !== null && (
                        <span>· Min DSA: {job.min_dsa_solved} solved</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span>
                      {job.applicationCount} application
                      {job.applicationCount === 1 ? "" : "s"} ·{" "}
                      {job.shortlistedCount} shortlisted
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isVerified && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/recruiter/candidates?jobId=${job.id}`}>
                          Find Matching Candidates
                        </Link>
                      </Button>
                    )}
                    <Button
                      asChild
                      size="sm"
                      className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                    >
                      <Link href={`/recruiter/jobs/${job.id}`}>
                        View Applications ({job.applicationCount})
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-[#F5F2EA] text-[#202923]">
          <DialogHeader>
            <DialogTitle>
              {editingJob ? "Edit Opportunity" : "Create Job / Internship Opportunity"}
            </DialogTitle>
            <DialogDescription>
              Specify technical requirements, quantitative benchmarks, and work
              details. Matching candidates are ranked transparently against these
              criteria.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveJob} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="job-title">Job Title</Label>
                <Input
                  id="job-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Full-Stack Software Engineer"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="job-desc">Job Description</Label>
                <Textarea
                  id="job-desc"
                  required
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe responsibilities, engineering stack, and evaluation expectations."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Employment Type</Label>
                <Select
                  value={form.employment_type}
                  onValueChange={(v) =>
                    setForm({
                      ...form,
                      employment_type: v as EmploymentType,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employmentTypeValues.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Work Mode</Label>
                <Select
                  value={form.work_mode}
                  onValueChange={(v) =>
                    setForm({ ...form, work_mode: v as WorkMode })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {workModeValues.map((w) => (
                      <SelectItem key={w} value={w}>
                        {w}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="job-location">Location</Label>
                <Input
                  id="job-location"
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Bengaluru / Hybrid"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="job-openings">Openings</Label>
                  <Input
                    id="job-openings"
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={form.openings}
                    onChange={(e) =>
                      setForm({ ...form, openings: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={form.status}
                    onValueChange={(v) =>
                      setForm({ ...form, status: v as JobStatus })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {jobStatusValues.map((s) => (
                        <SelectItem
                          key={s}
                          value={s}
                          disabled={s === "Published" && !isVerified}
                        >
                          {s}
                          {s === "Published" && !isVerified
                            ? " (Verify First)"
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="job-req-skills">
                  Required Technologies &amp; Skills (comma-separated)
                </Label>
                <Input
                  id="job-req-skills"
                  required
                  value={form.required_skills_text}
                  onChange={(e) =>
                    setForm({ ...form, required_skills_text: e.target.value })
                  }
                  placeholder="TypeScript, React, Next.js, PostgreSQL"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="job-pref-skills">
                  Preferred Skills (comma-separated, optional)
                </Label>
                <Input
                  id="job-pref-skills"
                  value={form.preferred_skills_text}
                  onChange={(e) =>
                    setForm({ ...form, preferred_skills_text: e.target.value })
                  }
                  placeholder="Docker, Node.js, System Design"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="job-elig">
                  Eligibility Criteria (optional)
                </Label>
                <Input
                  id="job-elig"
                  value={form.eligibility_criteria}
                  onChange={(e) =>
                    setForm({ ...form, eligibility_criteria: e.target.value })
                  }
                  placeholder="B.Tech / B.E. graduating 2026–2027"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="job-cgpa">Min CGPA (0–10, optional)</Label>
                <Input
                  id="job-cgpa"
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={form.min_cgpa}
                  onChange={(e) =>
                    setForm({ ...form, min_cgpa: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="job-apt">
                  Min Aptitude Score % (optional)
                </Label>
                <Input
                  id="job-apt"
                  type="number"
                  min={0}
                  max={100}
                  value={form.min_aptitude_score}
                  onChange={(e) =>
                    setForm({ ...form, min_aptitude_score: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="job-dsa">Min DSA Problems Solved (optional)</Label>
                <Input
                  id="job-dsa"
                  type="number"
                  min={0}
                  value={form.min_dsa_solved}
                  onChange={(e) =>
                    setForm({ ...form, min_dsa_solved: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="job-deadline">
                  Application Deadline (optional)
                </Label>
                <Input
                  id="job-deadline"
                  type="date"
                  value={form.application_deadline}
                  onChange={(e) =>
                    setForm({ ...form, application_deadline: e.target.value })
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingJob ? (
                  "Save Changes"
                ) : (
                  "Create Opportunity"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingJob)}
        onOpenChange={(open) => {
          if (!open) setDeletingJob(null);
        }}
        title="Delete job opening?"
        description={`This will permanently remove "${deletingJob?.title ?? ""}" and its associated applications.`}
        onConfirm={handleConfirmDelete}
        isDeleting={deleting}
      />
    </div>
  );
}
