"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  BrainCircuit,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { AptitudeTestRow } from "@/types/database";
import {
  aptitudeSectionValues,
  aptitudeTestSchema,
  type AptitudeTestInput,
} from "@/lib/validators/aptitude-test";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface AptitudeWorkspaceProps {
  initialTests: AptitudeTestRow[];
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function calcAccuracy(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((correct / total) * 100).toFixed(1));
}

export function AptitudeWorkspace({ initialTests }: AptitudeWorkspaceProps) {
  const router = useRouter();
  const [tests, setTests] = useState<AptitudeTestRow[]>(initialTests);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<AptitudeTestRow | null>(null);
  const [deletingTest, setDeletingTest] = useState<AptitudeTestRow | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(aptitudeTestSchema),
    defaultValues: {
      section: "Quantitative",
      total_questions: 25,
      correct_answers: 18,
      time_taken_minutes: 25,
      test_date: getTodayIso(),
    },
  });

  const summary = useMemo(() => {
    const totalQuestions = tests.reduce((acc, t) => acc + t.total_questions, 0);
    const totalCorrect = tests.reduce((acc, t) => acc + t.correct_answers, 0);
    const avgAccuracy =
      tests.length > 0
        ? Number(
            (
              tests.reduce(
                (acc, t) =>
                  acc + calcAccuracy(t.correct_answers, t.total_questions),
                0
              ) / tests.length
            ).toFixed(1)
          )
        : null;

    const sectionStats = aptitudeSectionValues.map((section) => {
      const items = tests.filter((t) => t.section === section);
      const q = items.reduce((a, b) => a + b.total_questions, 0);
      const c = items.reduce((a, b) => a + b.correct_answers, 0);
      return {
        section,
        attempts: items.length,
        accuracy: items.length > 0 ? calcAccuracy(c, q) : null,
      };
    });

    return {
      totalTests: tests.length,
      totalQuestions,
      totalCorrect,
      avgAccuracy,
      sectionStats,
    };
  }, [tests]);

  function openAddDialog() {
    setEditingTest(null);
    form.reset({
      section: "Quantitative",
      total_questions: 25,
      correct_answers: 18,
      time_taken_minutes: 25,
      test_date: getTodayIso(),
    });
    setDialogOpen(true);
  }

  function openEditDialog(test: AptitudeTestRow) {
    setEditingTest(test);
    form.reset({
      section: test.section,
      total_questions: test.total_questions,
      correct_answers: test.correct_answers,
      time_taken_minutes: test.time_taken_minutes,
      test_date: test.test_date ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: AptitudeTestInput) {
    try {
      if (editingTest) {
        const updated = await apiRequest<AptitudeTestRow>(
          `/api/aptitude/${editingTest.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(values),
          }
        );
        setTests((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        toast.success("Aptitude test updated");
      } else {
        const created = await apiRequest<AptitudeTestRow>("/api/aptitude", {
          method: "POST",
          body: JSON.stringify(values),
        });
        setTests((prev) => [created, ...prev]);
        toast.success("Aptitude test logged");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save test result"
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTest) return;
    setIsDeleting(true);
    try {
      await apiRequest<{ id: string }>(`/api/aptitude/${deletingTest.id}`, {
        method: "DELETE",
      });
      setTests((prev) => prev.filter((row) => row.id !== deletingTest.id));
      toast.success("Aptitude test deleted");
      setDeletingTest(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete test result"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Screening Readiness"
        title="Aptitude Tracker"
        description="Log timed quantitative, logical, verbal, and mixed aptitude assessments with section-wise accuracy tracking."
        action={
          <Button
            type="button"
            onClick={openAddDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Log Test Result
          </Button>
        }
      />

      {/* Overall & Section Performance */}
      <section
        aria-label="Aptitude summary and section performance"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="col-span-2 rounded-md border border-[#202923] bg-[#202923] p-4 text-[#F5F2EA] sm:col-span-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#B7C7AE]">
            Average Accuracy
          </p>
          <p className="mt-1 text-2xl font-semibold">
            {summary.avgAccuracy !== null ? `${summary.avgAccuracy}%` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A9B7C7]">
            {summary.totalTests} {summary.totalTests === 1 ? "test" : "tests"}
          </p>
        </div>

        {summary.sectionStats.map((sec) => (
          <div
            key={sec.section}
            className="rounded-md border border-border bg-card p-4"
          >
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {sec.section}
            </p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {sec.accuracy !== null ? `${sec.accuracy}%` : "—"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {sec.attempts} {sec.attempts === 1 ? "attempt" : "attempts"}
            </p>
          </div>
        ))}
      </section>

      {/* Test History */}
      {tests.length === 0 ? (
        <EmptyState
          icon={BrainCircuit}
          title="No aptitude tests recorded yet"
          description="Log your Quantitative, Logical, Verbal, or Mixed drill results to calculate section accuracy and pacing."
          action={
            <Button
              type="button"
              onClick={openAddDialog}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Plus className="h-4 w-4" />
              Log First Test
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {tests.map((test) => {
            const accuracy = calcAccuracy(
              test.correct_answers,
              test.total_questions
            );
            return (
              <article
                key={test.id}
                className="flex flex-col gap-4 rounded-md border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-sm border border-[#202923] bg-[#202923] px-2 py-0.5 font-mono text-[11px] font-medium text-[#F5F2EA]">
                      {test.section}
                    </span>
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {test.correct_answers}/{test.total_questions} correct (
                      {accuracy}%)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="h-3.5 w-3.5" />
                      {test.time_taken_minutes} min
                    </span>
                    {test.test_date && (
                      <span className="font-mono">Date: {test.test_date}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-sm border px-2.5 py-1 font-mono text-xs font-semibold ${
                      accuracy >= 75
                        ? "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]"
                        : accuracy >= 50
                        ? "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                        : "border-[#C58A55]/60 bg-[#C58A55]/20 text-[#202923]"
                    }`}
                  >
                    {accuracy}%
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(test)}
                    className="gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingTest(test)}
                    className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Aptitude Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingTest ? "Edit Aptitude Result" : "Log Aptitude Test"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Record question counts and duration to compute accuracy.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="apt-section">Section</Label>
                <Controller
                  control={form.control}
                  name="section"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="apt-section">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {aptitudeSectionValues.map((sec) => (
                          <SelectItem key={sec} value={sec}>
                            {sec}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={form.formState.errors.section?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="apt-date">Test Date</Label>
                <Input
                  id="apt-date"
                  type="date"
                  {...form.register("test_date")}
                />
                <FieldError message={form.formState.errors.test_date?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="apt-total">Total Questions</Label>
                <Input
                  id="apt-total"
                  type="number"
                  min={1}
                  {...form.register("total_questions", { valueAsNumber: true })}
                />
                <FieldError
                  message={form.formState.errors.total_questions?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="apt-correct">Correct Answers</Label>
                <Input
                  id="apt-correct"
                  type="number"
                  min={0}
                  {...form.register("correct_answers", { valueAsNumber: true })}
                />
                <FieldError
                  message={form.formState.errors.correct_answers?.message}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="apt-time">Time Taken (minutes)</Label>
                <Input
                  id="apt-time"
                  type="number"
                  min={1}
                  {...form.register("time_taken_minutes", {
                    valueAsNumber: true,
                  })}
                />
                <FieldError
                  message={form.formState.errors.time_taken_minutes?.message}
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
                disabled={form.formState.isSubmitting}
                className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingTest ? (
                  "Save Changes"
                ) : (
                  "Log Result"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingTest)}
        onOpenChange={(open) => {
          if (!open) setDeletingTest(null);
        }}
        title="Delete Aptitude Test"
        itemName={
          deletingTest
            ? `${deletingTest.section} (${deletingTest.correct_answers}/${deletingTest.total_questions})`
            : undefined
        }
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
