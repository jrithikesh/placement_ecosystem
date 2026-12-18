"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import type { GoalRow } from "@/types/database";
import {
  goalCategoryValues,
  goalSchema,
  goalStatusValues,
  isGoalPastDeadline,
  type GoalInput,
} from "@/lib/validators/goal";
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

interface GoalsWorkspaceProps {
  initialGoals: GoalRow[];
  todayIso: string;
}

function getEffectiveStatus(
  goal: GoalRow,
  todayIso: string
): GoalRow["status"] {
  if (goal.status === "Completed") return "Completed";
  if (isGoalPastDeadline(goal.deadline, goal.status, todayIso)) return "Overdue";
  return goal.status;
}

export function GoalsWorkspace({
  initialGoals,
  todayIso,
}: GoalsWorkspaceProps) {
  const router = useRouter();
  const [goals, setGoals] = useState<GoalRow[]>(initialGoals);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRow | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<GoalRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: "",
      category: "DSA",
      target_value: 20,
      current_value: 0,
      deadline: "",
      status: "Active",
    },
  });

  const summary = useMemo(() => {
    let active = 0;
    let completed = 0;
    let overdue = 0;

    for (const goal of goals) {
      const effective = getEffectiveStatus(goal, todayIso);
      if (effective === "Completed") completed += 1;
      else if (effective === "Overdue") overdue += 1;
      else active += 1;
    }

    return { total: goals.length, active, completed, overdue };
  }, [goals, todayIso]);

  function openAddDialog() {
    setEditingGoal(null);
    form.reset({
      title: "",
      category: "DSA",
      target_value: 20,
      current_value: 0,
      deadline: "",
      status: "Active",
    });
    setDialogOpen(true);
  }

  function openEditDialog(goal: GoalRow) {
    setEditingGoal(goal);
    form.reset({
      title: goal.title,
      category: goal.category,
      target_value: goal.target_value,
      current_value: goal.current_value,
      deadline: goal.deadline ?? "",
      status: getEffectiveStatus(goal, todayIso),
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: GoalInput) {
    const computedStatus: GoalRow["status"] =
      values.status === "Completed"
        ? "Completed"
        : isGoalPastDeadline(values.deadline, values.status, todayIso)
        ? "Overdue"
        : "Active";

    const payload: GoalInput = {
      ...values,
      status: computedStatus,
    };

    try {
      if (editingGoal) {
        const updated = await apiRequest<GoalRow>(
          `/api/goals/${editingGoal.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
        setGoals((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        toast.success("Goal updated");
      } else {
        const created = await apiRequest<GoalRow>("/api/goals", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setGoals((prev) => [...prev, created]);
        toast.success("Goal created");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save goal");
    }
  }

  async function handleIncrementProgress(goal: GoalRow) {
    const nextValue = goal.current_value + 1;
    const nextStatus =
      goal.status === "Completed"
        ? "Completed"
        : isGoalPastDeadline(goal.deadline, "Active", todayIso)
        ? "Overdue"
        : "Active";

    setUpdatingId(goal.id);
    try {
      const updated = await apiRequest<GoalRow>(`/api/goals/${goal.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          current_value: nextValue,
          status: nextStatus,
        }),
      });
      setGoals((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      toast.success("Progress updated");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update progress"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleMarkCompleted(goal: GoalRow) {
    if (goal.current_value < goal.target_value) {
      toast.error(
        `Reach the target (${goal.current_value}/${goal.target_value}) before marking this goal completed.`
      );
      return;
    }

    setUpdatingId(goal.id);
    try {
      const updated = await apiRequest<GoalRow>(`/api/goals/${goal.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Completed" }),
      });
      setGoals((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      toast.success("Goal marked completed");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to mark goal completed"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingGoal) return;
    setIsDeleting(true);
    try {
      await apiRequest<{ id: string }>(`/api/goals/${deletingGoal.id}`, {
        method: "DELETE",
      });
      setGoals((prev) => prev.filter((row) => row.id !== deletingGoal.id));
      toast.success("Goal deleted");
      setDeletingGoal(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete goal");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Milestone Planning"
        title="Preparation Goals"
        description="Set measurable targets across DSA, projects, mock interviews, and aptitude drills with deadline tracking."
        action={
          <Button
            type="button"
            onClick={openAddDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Create Goal
          </Button>
        }
      />

      {/* Summary Counts */}
      <section
        aria-label="Goals summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Total Goals
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.total}
          </p>
        </div>
        <div className="rounded-md border border-[#A9B7C7] bg-[#A9B7C7]/20 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Active
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {summary.active}
          </p>
        </div>
        <div className="rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Completed
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {summary.completed}
          </p>
        </div>
        <div className="rounded-md border border-[#C58A55]/60 bg-[#C58A55]/15 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Overdue
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {summary.overdue}
          </p>
        </div>
      </section>

      {/* Goals List */}
      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No preparation goals set yet"
          description="Create concrete numeric targets with deadlines to stay on pace across your placement preparation."
          action={
            <Button
              type="button"
              onClick={openAddDialog}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Plus className="h-4 w-4" />
              Create First Goal
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const effectiveStatus = getEffectiveStatus(goal, todayIso);
            const rawPercent = Math.round(
              (goal.current_value / goal.target_value) * 100
            );
            const barPercent = Math.min(100, Math.max(0, rawPercent));
            const targetReached = goal.current_value >= goal.target_value;

            return (
              <article
                key={goal.id}
                className="rounded-md border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
                        {goal.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium ${
                          effectiveStatus === "Completed"
                            ? "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]"
                            : effectiveStatus === "Overdue"
                            ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                            : "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                        }`}
                      >
                        {effectiveStatus === "Overdue" && (
                          <AlertTriangle className="h-3 w-3 text-[#C58A55]" />
                        )}
                        {effectiveStatus}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-foreground">
                      {goal.title}
                    </h2>
                    <p className="font-mono text-xs text-muted-foreground">
                      Progress: {goal.current_value} / {goal.target_value} (
                      {rawPercent}%)
                      {goal.deadline ? ` · Deadline: ${goal.deadline}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {effectiveStatus !== "Completed" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updatingId === goal.id}
                        onClick={() => handleIncrementProgress(goal)}
                      >
                        +1 Progress
                      </Button>
                    )}

                    {effectiveStatus !== "Completed" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={updatingId === goal.id || !targetReached}
                        onClick={() => handleMarkCompleted(goal)}
                        title={
                          targetReached
                            ? "Mark goal completed"
                            : "Reach target value before marking completed"
                        }
                        className="gap-1.5 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90 disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Completed
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(goal)}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeletingGoal(goal)}
                      className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div
                  role="progressbar"
                  aria-valuenow={barPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${goal.title} progress`}
                  className="mt-4 h-2 w-full overflow-hidden rounded-sm bg-secondary"
                >
                  <div
                    className={`h-full transition-all ${
                      effectiveStatus === "Completed"
                        ? "bg-[#B7C7AE]"
                        : effectiveStatus === "Overdue"
                        ? "bg-[#C58A55]"
                        : "bg-[#202923]"
                    }`}
                    style={{ width: `${barPercent}%` }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Goal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingGoal ? "Edit Goal" : "Create Preparation Goal"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Goals remain Active or Overdue until current progress reaches
              your target value.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="goal-title">Goal Title</Label>
              <Input
                id="goal-title"
                type="text"
                placeholder="Solve 150 Blind/NeetCode DSA Problems"
                {...form.register("title")}
              />
              <FieldError message={form.formState.errors.title?.message} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="goal-category">Category</Label>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="goal-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {goalCategoryValues.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={form.formState.errors.category?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-deadline">Deadline</Label>
                <Input
                  id="goal-deadline"
                  type="date"
                  {...form.register("deadline")}
                />
                <FieldError message={form.formState.errors.deadline?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-target">Target Value</Label>
                <Input
                  id="goal-target"
                  type="number"
                  min={1}
                  {...form.register("target_value", { valueAsNumber: true })}
                />
                <FieldError
                  message={form.formState.errors.target_value?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-current">Current Value</Label>
                <Input
                  id="goal-current"
                  type="number"
                  min={0}
                  {...form.register("current_value", { valueAsNumber: true })}
                />
                <FieldError
                  message={form.formState.errors.current_value?.message}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="goal-status">Status</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="goal-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {goalStatusValues.map((st) => (
                          <SelectItem key={st} value={st}>
                            {st}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={form.formState.errors.status?.message} />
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
                ) : editingGoal ? (
                  "Save Changes"
                ) : (
                  "Create Goal"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(open) => {
          if (!open) setDeletingGoal(null);
        }}
        title="Delete Goal"
        itemName={deletingGoal?.title}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
