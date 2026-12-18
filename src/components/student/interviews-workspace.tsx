"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Mic, Pencil, Plus, Trash2 } from "lucide-react";
import type { MockInterviewRow } from "@/types/database";
import {
  interviewTypeValues,
  mockInterviewSchema,
  type MockInterviewInput,
} from "@/lib/validators/mock-interview";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/forms/field-error";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDeleteDialog } from "@/components/layout/confirm-delete-dialog";

interface InterviewsWorkspaceProps {
  initialInterviews: MockInterviewRow[];
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function computeInterviewOverall(item: MockInterviewRow): number | null {
  const scores = [
    item.problem_solving_score,
    item.code_quality_score,
    item.communication_score,
    item.confidence_score,
  ].filter((v): v is number => typeof v === "number");

  if (scores.length === 0) return null;
  const sum = scores.reduce((acc, s) => acc + s, 0);
  return Math.round(sum / scores.length);
}

function avgDimension(
  rows: MockInterviewRow[],
  pick: (row: MockInterviewRow) => number | null
): number | null {
  const values = rows
    .map(pick)
    .filter((v): v is number => typeof v === "number");
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function InterviewsWorkspace({
  initialInterviews,
}: InterviewsWorkspaceProps) {
  const router = useRouter();
  const [interviews, setInterviews] =
    useState<MockInterviewRow[]>(initialInterviews);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInterview, setEditingInterview] =
    useState<MockInterviewRow | null>(null);
  const [deletingInterview, setDeletingInterview] =
    useState<MockInterviewRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(mockInterviewSchema),
    defaultValues: {
      interview_type: "Technical",
      interviewer: "",
      problem_solving_score: 75,
      code_quality_score: 75,
      communication_score: 75,
      confidence_score: 75,
      feedback: "",
      interview_date: getTodayIso(),
    },
  });

  const summary = useMemo(() => {
    const overallValues = interviews
      .map(computeInterviewOverall)
      .filter((v): v is number => v !== null);
    const overallScore =
      overallValues.length > 0
        ? Math.round(
            overallValues.reduce((a, b) => a + b, 0) / overallValues.length
          )
        : null;

    return {
      total: interviews.length,
      overallScore,
      problemSolving: avgDimension(interviews, (r) => r.problem_solving_score),
      codeQuality: avgDimension(interviews, (r) => r.code_quality_score),
      communication: avgDimension(interviews, (r) => r.communication_score),
      confidence: avgDimension(interviews, (r) => r.confidence_score),
    };
  }, [interviews]);

  function openAddDialog() {
    setEditingInterview(null);
    form.reset({
      interview_type: "Technical",
      interviewer: "",
      problem_solving_score: 75,
      code_quality_score: 75,
      communication_score: 75,
      confidence_score: 75,
      feedback: "",
      interview_date: getTodayIso(),
    });
    setDialogOpen(true);
  }

  function openEditDialog(item: MockInterviewRow) {
    setEditingInterview(item);
    form.reset({
      interview_type: item.interview_type,
      interviewer: item.interviewer ?? "",
      problem_solving_score: item.problem_solving_score ?? undefined,
      code_quality_score: item.code_quality_score ?? undefined,
      communication_score: item.communication_score ?? undefined,
      confidence_score: item.confidence_score ?? undefined,
      feedback: item.feedback ?? "",
      interview_date: item.interview_date ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: MockInterviewInput) {
    try {
      if (editingInterview) {
        const updated = await apiRequest<MockInterviewRow>(
          `/api/interviews/${editingInterview.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(values),
          }
        );
        setInterviews((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        toast.success("Interview record updated");
      } else {
        const created = await apiRequest<MockInterviewRow>("/api/interviews", {
          method: "POST",
          body: JSON.stringify(values),
        });
        setInterviews((prev) => [created, ...prev]);
        toast.success("Interview record logged");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save interview record"
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deletingInterview) return;
    setIsDeleting(true);
    try {
      await apiRequest<{ id: string }>(
        `/api/interviews/${deletingInterview.id}`,
        { method: "DELETE" }
      );
      setInterviews((prev) =>
        prev.filter((row) => row.id !== deletingInterview.id)
      );
      toast.success("Interview record deleted");
      setDeletingInterview(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete interview record"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Interview Readiness"
        title="Mock Interviews"
        description="Log technical, HR, and system design mock rounds with dimension-level scores and interviewer feedback."
        action={
          <Button
            type="button"
            onClick={openAddDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Log Interview
          </Button>
        }
      />

      {/* Overall & Dimension Breakdown */}
      <section
        aria-label="Mock interview performance dimensions"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="col-span-2 rounded-md border border-[#202923] bg-[#202923] p-4 text-[#F5F2EA] sm:col-span-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#B7C7AE]">
            Overall Score
          </p>
          <p className="mt-1 text-2xl font-semibold">
            {summary.overallScore !== null ? `${summary.overallScore}/100` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A9B7C7]">
            Across {summary.total} {summary.total === 1 ? "session" : "sessions"}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Problem Solving
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.problemSolving !== null ? `${summary.problemSolving}` : "—"}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Code Quality
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.codeQuality !== null ? `${summary.codeQuality}` : "—"}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Communication
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.communication !== null ? `${summary.communication}` : "—"}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Confidence
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.confidence !== null ? `${summary.confidence}` : "—"}
          </p>
        </div>
      </section>

      {/* History List */}
      {interviews.length === 0 ? (
        <EmptyState
          icon={Mic}
          title="No mock interviews logged yet"
          description="Record mock interview assessments across Technical, HR, and System Design rounds to track rubric progression."
          action={
            <Button
              type="button"
              onClick={openAddDialog}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Plus className="h-4 w-4" />
              Log First Mock Interview
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((item) => {
            const overall = computeInterviewOverall(item);
            return (
              <article
                key={item.id}
                className="rounded-md border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-sm border border-[#202923] bg-[#202923] px-2 py-0.5 font-mono text-[11px] font-medium text-[#F5F2EA]">
                        {item.interview_type}
                      </span>
                      <h2 className="text-base font-semibold text-foreground">
                        {item.interviewer || "Peer / Mock Panel"}
                      </h2>
                      {item.interview_date && (
                        <span className="font-mono text-xs text-muted-foreground">
                          · {item.interview_date}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {overall !== null && (
                      <span className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/30 px-2.5 py-1 font-mono text-xs font-semibold text-[#202923]">
                        Avg {overall}/100
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(item)}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeletingInterview(item)}
                      className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Dimension scores */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-sm border border-border bg-background px-3 py-2">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      Problem Solving
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {item.problem_solving_score ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-sm border border-border bg-background px-3 py-2">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      Code Quality
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {item.code_quality_score ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-sm border border-border bg-background px-3 py-2">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      Communication
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {item.communication_score ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-sm border border-border bg-background px-3 py-2">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      Confidence
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {item.confidence_score ?? "—"}
                    </p>
                  </div>
                </div>

                {item.feedback && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {item.feedback}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Interview Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingInterview ? "Edit Mock Interview" : "Log Mock Interview"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Enter assessment scores (0–100) and qualitative interviewer
              feedback.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="interview-type">Interview Type</Label>
                <Controller
                  control={form.control}
                  name="interview_type"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="interview-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {interviewTypeValues.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError
                  message={form.formState.errors.interview_type?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="interview-date">Interview Date</Label>
                <Input
                  id="interview-date"
                  type="date"
                  {...form.register("interview_date")}
                />
                <FieldError
                  message={form.formState.errors.interview_date?.message}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="interview-interviewer">Interviewer Name</Label>
                <Input
                  id="interview-interviewer"
                  type="text"
                  placeholder="Alumni Mentor — Backend Engineer"
                  {...form.register("interviewer")}
                />
                <FieldError
                  message={form.formState.errors.interviewer?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="score-ps">Problem Solving (0–100)</Label>
                <Input
                  id="score-ps"
                  type="number"
                  min={0}
                  max={100}
                  {...form.register("problem_solving_score", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={form.formState.errors.problem_solving_score?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="score-cq">Code Quality (0–100)</Label>
                <Input
                  id="score-cq"
                  type="number"
                  min={0}
                  max={100}
                  {...form.register("code_quality_score", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={form.formState.errors.code_quality_score?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="score-comm">Communication (0–100)</Label>
                <Input
                  id="score-comm"
                  type="number"
                  min={0}
                  max={100}
                  {...form.register("communication_score", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={form.formState.errors.communication_score?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="score-conf">Confidence (0–100)</Label>
                <Input
                  id="score-conf"
                  type="number"
                  min={0}
                  max={100}
                  {...form.register("confidence_score", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={form.formState.errors.confidence_score?.message}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="interview-feedback">Feedback</Label>
                <Textarea
                  id="interview-feedback"
                  rows={3}
                  placeholder="Key strengths, weak areas, and follow-up action items."
                  {...form.register("feedback")}
                />
                <FieldError message={form.formState.errors.feedback?.message} />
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
                disabled={form.formState.isSubmitting}
                className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingInterview ? (
                  "Save Changes"
                ) : (
                  "Log Interview"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingInterview)}
        onOpenChange={(open) => {
          if (!open) setDeletingInterview(null);
        }}
        title="Delete Mock Interview"
        itemName={
          deletingInterview
            ? `${deletingInterview.interview_type} (${
                deletingInterview.interviewer || "Mock Panel"
              })`
            : undefined
        }
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
