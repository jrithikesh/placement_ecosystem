"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { DsaAttemptRow, Json } from "@/types/database";
import type { PublicGitHubConnection } from "@/lib/github/sync";
import {
  DSA_TOPICS,
  dsaAttemptSchema,
  dsaDifficultyValues,
  dsaStatusValues,
  type DsaAttemptInput,
} from "@/lib/validators/dsa-attempt";
import {
  parseCachedInterviewPrep,
  type InterviewPrepNotes,
} from "@/lib/validators/interview-prep";
import { apiRequest } from "@/lib/api/client";
import { GitHubLeetSyncPanel } from "./github-leetsync-panel";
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
import {
  DsaInterviewPrepDialog,
  type InterviewPrepResultState,
} from "./dsa-interview-prep-dialog";

interface DsaTrackerWorkspaceProps {
  initialAttempts: DsaAttemptRow[];
  initialGitHubConnection?: PublicGitHubConnection | null;
  oauthConfigured?: boolean;
  githubCallbackBanner?: { type: "error" | "success"; message: string } | null;
}

function difficultyBadgeClass(difficulty: DsaAttemptRow["difficulty"]) {
  switch (difficulty) {
    case "Easy":
      return "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]";
    case "Medium":
      return "border-[#C58A55]/50 bg-[#C58A55]/15 text-[#202923]";
    case "Hard":
      return "border-destructive/40 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function statusBadgeClass(status: DsaAttemptRow["status"]) {
  switch (status) {
    case "Solved":
      return "border-[#B7C7AE] bg-[#B7C7AE]/40 text-[#202923]";
    case "Attempted":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "Needs Revision":
      return "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]";
    case "Synced from GitHub":
      return "border-[#202923]/30 bg-[#202923]/10 text-[#202923]";
  }
}

function formatMetadataSourceLabel(source?: DsaAttemptRow["metadata_source"]): string {
  switch (source) {
    case "github_readme":
      return "README Metadata";
    case "external_api":
      return "Catalog Enriched";
    case "github_file":
      return "File Inferred";
    case "pending":
      return "Metadata Pending";
    default:
      return "Manual";
  }
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DsaTrackerWorkspace({
  initialAttempts,
  initialGitHubConnection = null,
  oauthConfigured = false,
  githubCallbackBanner = null,
}: DsaTrackerWorkspaceProps) {
  const router = useRouter();
  const [attempts, setAttempts] = useState<DsaAttemptRow[]>(initialAttempts);

  const [searchQuery, setSearchQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAttempt, setEditingAttempt] = useState<DsaAttemptRow | null>(
    null
  );
  const [deletingAttempt, setDeletingAttempt] = useState<DsaAttemptRow | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [prepState, setPrepState] = useState<InterviewPrepResultState | null>(
    null
  );

  const form = useForm({
    resolver: zodResolver(dsaAttemptSchema),
    defaultValues: {
      title: "",
      platform: "LeetCode",
      problem_url: "",
      topic: "Arrays",
      difficulty: "Medium",
      status: "Solved",
      notes: "",
      solved_at: getTodayIso(),
    },
  });

  const allTopics = useMemo(() => {
    const set = new Set<string>(DSA_TOPICS);
    attempts.forEach((a) => set.add(a.topic));
    return Array.from(set);
  }, [attempts]);

  const counts = useMemo(() => {
    let solved = 0;
    let attempted = 0;
    let needsRevision = 0;
    let githubImported = 0;
    let metadataPending = 0;

    for (const item of attempts) {
      if (item.status === "Solved") solved += 1;
      else if (item.status === "Attempted") attempted += 1;
      else if (item.status === "Needs Revision") needsRevision += 1;

      if ((item.source ?? "manual") === "github") {
        githubImported += 1;
      }
      if (
        item.metadata_confidence === "pending" ||
        item.topic === "Metadata Pending" ||
        item.difficulty === null
      ) {
        metadataPending += 1;
      }
    }

    return {
      total: attempts.length,
      solved,
      attempted,
      needsRevision,
      githubImported,
      metadataPending,
    };
  }, [attempts]);

  const languageBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of attempts) {
      const lang = item.programming_language?.trim();
      if (!lang) continue;
      map.set(lang, (map.get(lang) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [attempts]);

  async function refreshAttemptsFromApi() {
    try {
      const latest = await apiRequest<DsaAttemptRow[]>("/api/dsa");
      setAttempts(latest);
    } catch {
      router.refresh();
    }
  }

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; solved: number }>();
    for (const item of attempts) {
      const current = map.get(item.topic) ?? { total: 0, solved: 0 };
      current.total += 1;
      if (item.status === "Solved") {
        current.solved += 1;
      }
      map.set(item.topic, current);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attempts.filter((item) => {
      if (q && !item.title.toLowerCase().includes(q)) return false;
      if (topicFilter !== "ALL" && item.topic !== topicFilter) return false;
      if (difficultyFilter !== "ALL" && item.difficulty !== difficultyFilter)
        return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      return true;
    });
  }, [attempts, searchQuery, topicFilter, difficultyFilter, statusFilter]);

  function openAddDialog() {
    setEditingAttempt(null);
    form.reset({
      title: "",
      platform: "LeetCode",
      problem_url: "",
      topic: "Arrays",
      difficulty: "Medium",
      status: "Solved",
      notes: "",
      solved_at: getTodayIso(),
    });
    setDialogOpen(true);
  }

  function openEditDialog(item: DsaAttemptRow) {
    setEditingAttempt(item);
    form.reset({
      title: item.title,
      platform: item.platform,
      problem_url: item.problem_url ?? "",
      topic: item.topic === "Metadata Pending" ? "Arrays" : item.topic,
      difficulty: item.difficulty ?? "Medium",
      status: item.status,
      notes: item.notes ?? "",
      solved_at: item.solved_at ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: DsaAttemptInput) {
    try {
      if (editingAttempt) {
        const updated = await apiRequest<DsaAttemptRow>(
          `/api/dsa/${editingAttempt.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(values),
          }
        );
        setAttempts((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        toast.success("Problem updated");
      } else {
        const created = await apiRequest<DsaAttemptRow>("/api/dsa", {
          method: "POST",
          body: JSON.stringify(values),
        });
        setAttempts((prev) => [created, ...prev]);
        toast.success("Problem logged");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save problem"
      );
    }
  }

  async function handleStatusChange(
    item: DsaAttemptRow,
    nextStatus: DsaAttemptRow["status"]
  ) {
    if (item.status === nextStatus) return;
    setUpdatingId(item.id);
    try {
      const updated = await apiRequest<DsaAttemptRow>(`/api/dsa/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          ...(nextStatus === "Solved" && !item.solved_at
            ? { solved_at: getTodayIso() }
            : {}),
        }),
      });
      setAttempts((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      toast.success(`Marked as ${nextStatus}`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleGenerateInterviewPrep(item: DsaAttemptRow) {
    const preCached = parseCachedInterviewPrep(item.ai_interview_notes);
    if (preCached) {
      setPrepState({
        attempt: item,
        notes: preCached,
        cached: true,
        isLoading: false,
        error: null,
      });
      return;
    }

    setPrepState({
      attempt: item,
      notes: null,
      cached: false,
      isLoading: true,
      error: null,
    });

    try {
      const response = await apiRequest<{
        attemptId: string;
        cached: boolean;
        notes: InterviewPrepNotes;
      }>(`/api/dsa/${item.id}/interview-prep`, {
        method: "POST",
      });

      const updatedAttempt: DsaAttemptRow = {
        ...item,
        ai_interview_notes: response.notes as unknown as Json,
      };

      setAttempts((prev) =>
        prev.map((row) => (row.id === item.id ? updatedAttempt : row))
      );
      setPrepState({
        attempt: updatedAttempt,
        notes: response.notes,
        cached: response.cached,
        isLoading: false,
        error: null,
      });

      if (!response.cached) {
        toast.success("Interview preparation generated");
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to generate interview preparation";
      setPrepState({
        attempt: item,
        notes: null,
        cached: false,
        isLoading: false,
        error: message,
      });
      toast.error(message);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingAttempt) return;
    setIsDeleting(true);
    try {
      await apiRequest<{ id: string }>(`/api/dsa/${deletingAttempt.id}`, {
        method: "DELETE",
      });
      setAttempts((prev) =>
        prev.filter((row) => row.id !== deletingAttempt.id)
      );
      toast.success("Problem deleted");
      setDeletingAttempt(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete problem"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function resetFilters() {
    setSearchQuery("");
    setTopicFilter("ALL");
    setDifficultyFilter("ALL");
    setStatusFilter("ALL");
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Algorithmic Readiness"
        title="DSA Tracker"
        description="Synchronize LeetSync solutions automatically from your personal GitHub repository, inspect topic & language coverage, and manage revision queues."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={openAddDialog}
            className="gap-2 border-border bg-card text-foreground hover:bg-secondary"
          >
            <Plus className="h-4 w-4" />
            Add Manual Entry
          </Button>
        }
      />

      {/* GitHub / LeetSync Connection Panel */}
      <GitHubLeetSyncPanel
        initialConnection={initialGitHubConnection}
        oauthConfigured={oauthConfigured}
        metadataPendingCount={counts.metadataPending}
        callbackBanner={githubCallbackBanner}
        onSyncCompleted={refreshAttemptsFromApi}
      />

      {/* Summary Counts */}
      <section
        aria-label="DSA summary counts"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Total Problems
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {counts.total}
          </p>
        </div>
        <div className="rounded-md border border-[#202923]/30 bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            GitHub Imported
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {counts.githubImported}
          </p>
        </div>
        <div className="rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Verified Solved
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {counts.solved}
          </p>
        </div>
        <div className="rounded-md border border-[#C58A55]/60 bg-[#C58A55]/15 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Needs Revision
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {counts.needsRevision}
          </p>
        </div>
        <div className="rounded-md border border-[#A9B7C7] bg-[#A9B7C7]/20 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Metadata Pending
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {counts.metadataPending}
          </p>
        </div>
      </section>

      {languageBreakdown.length > 0 && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Programming Language Distribution
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {languageBreakdown.map(([lang, count]) => (
              <span
                key={lang}
                className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground"
              >
                <span className="font-medium">{lang}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {count} file{count === 1 ? "" : "s"}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Topic-wise Breakdown */}
      {topicBreakdown.length > 0 && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Topic-Wise Breakdown
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {topicBreakdown.map(([topic, stats]) => (
              <button
                key={topic}
                type="button"
                onClick={() =>
                  setTopicFilter((prev) => (prev === topic ? "ALL" : topic))
                }
                className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-xs transition-colors ${
                  topicFilter === topic
                    ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                <span className="font-medium">{topic}</span>
                <span className="font-mono text-[11px] opacity-80">
                  {stats.solved}/{stats.total} solved
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <section className="grid gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by problem title..."
            aria-label="Search by problem title"
            className="pl-9"
          />
        </div>

        <Select value={topicFilter} onValueChange={setTopicFilter}>
          <SelectTrigger aria-label="Filter by topic">
            <SelectValue placeholder="All Topics" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Topics</SelectItem>
            {allTopics.map((topic) => (
              <SelectItem key={topic} value={topic}>
                {topic}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
          <SelectTrigger aria-label="Filter by difficulty">
            <SelectValue placeholder="All Difficulties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Difficulties</SelectItem>
            {dsaDifficultyValues.map((diff) => (
              <SelectItem key={diff} value={diff}>
                {diff}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger aria-label="Filter by status">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            {dsaStatusValues.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      {/* Problem List */}
      {attempts.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No DSA attempts logged yet"
          description="Start recording problems from LeetCode, Codeforces, or GeeksforGeeks to build topic mastery and track revision items."
          action={
            <Button
              type="button"
              onClick={openAddDialog}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Plus className="h-4 w-4" />
              Log First Problem
            </Button>
          }
        />
      ) : filteredAttempts.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching problems"
          description="No DSA records match your active search or filter criteria."
          action={
            <Button type="button" variant="outline" onClick={resetFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredAttempts.map((item) => (
            <article
              key={item.id}
              className="rounded-md border border-border bg-card p-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                        (item.source ?? "manual") === "github"
                          ? "border-[#202923]/30 bg-[#202923] text-[#F5F2EA]"
                          : "border-border bg-secondary text-foreground"
                      }`}
                    >
                      {(item.source ?? "manual") === "github"
                        ? "GitHub Imported"
                        : "Manually Added"}
                    </span>
                    {item.problem_url && (
                      <a
                        href={item.problem_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title}`}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                      >
                        {item.platform}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {!item.problem_url && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {item.platform}
                      </span>
                    )}
                    {item.source_file_url && (
                      <a
                        href={item.source_file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4"
                      >
                        <GitBranch className="h-3 w-3 text-[#C58A55]" />
                        Solution File
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
                      {item.topic}
                    </span>
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium ${difficultyBadgeClass(
                        item.difficulty
                      )}`}
                    >
                      {item.difficulty ?? "Difficulty Pending"}
                    </span>
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium ${statusBadgeClass(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                    {item.programming_language && (
                      <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
                        {item.programming_language}
                      </span>
                    )}
                    {(item.source ?? "manual") === "github" && (
                      <span className="rounded-sm border border-border/80 bg-secondary/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {formatMetadataSourceLabel(item.metadata_source)}
                      </span>
                    )}
                    {item.solved_at && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Date: {item.solved_at}
                      </span>
                    )}
                    {parseCachedInterviewPrep(item.ai_interview_notes) && (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/25 px-2 py-0.5 font-mono text-[10px] font-medium text-[#202923]">
                        <Sparkles className="h-2.5 w-2.5 text-[#C58A55]" />
                        Prep Cached
                      </span>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleGenerateInterviewPrep(item)}
                    className="gap-1.5 border-[#C58A55]/70 bg-[#FAF8F3] text-[#202923] hover:bg-[#C58A55]/15"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#C58A55]" />
                    {parseCachedInterviewPrep(item.ai_interview_notes)
                      ? "View Interview Prep"
                      : "Generate Interview Preparation"}
                  </Button>

                  {item.status !== "Solved" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={updatingId === item.id}
                      onClick={() => handleStatusChange(item, "Solved")}
                      className="gap-1.5 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Solved
                    </Button>
                  )}

                  <Select
                    value={item.status}
                    disabled={updatingId === item.id}
                    onValueChange={(val) =>
                      handleStatusChange(item, val as DsaAttemptRow["status"])
                    }
                  >
                    <SelectTrigger
                      aria-label={`Update status for ${item.title}`}
                      className="h-8 w-[145px] text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {dsaStatusValues.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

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
                    onClick={() => setDeletingAttempt(item)}
                    className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Problem Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingAttempt ? "Edit DSA Attempt" : "Log DSA Problem"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Record problem details, topic classification, current status, and
              complexity notes.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dsa-title">Problem Title</Label>
                <Input
                  id="dsa-title"
                  type="text"
                  placeholder="Binary Tree Level Order Traversal"
                  {...form.register("title")}
                />
                <FieldError message={form.formState.errors.title?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-platform">Platform</Label>
                <Input
                  id="dsa-platform"
                  type="text"
                  placeholder="LeetCode"
                  {...form.register("platform")}
                />
                <FieldError message={form.formState.errors.platform?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-topic">Topic</Label>
                <Controller
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "Medium"}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger id="dsa-topic">
                        <SelectValue placeholder="Select topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {allTopics.map((topic) => (
                          <SelectItem key={topic} value={topic}>
                            {topic}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={form.formState.errors.topic?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-difficulty">Difficulty</Label>
                <Controller
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "Medium"}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger id="dsa-difficulty">
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                      <SelectContent>
                        {dsaDifficultyValues.map((diff) => (
                          <SelectItem key={diff} value={diff}>
                            {diff}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError
                  message={form.formState.errors.difficulty?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-status">Status</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "Medium"}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger id="dsa-status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {dsaStatusValues.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={form.formState.errors.status?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-url">Problem URL</Label>
                <Input
                  id="dsa-url"
                  type="url"
                  placeholder="https://leetcode.com/problems/..."
                  {...form.register("problem_url")}
                />
                <FieldError
                  message={form.formState.errors.problem_url?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dsa-solved-at">Solved / Attempt Date</Label>
                <Input
                  id="dsa-solved-at"
                  type="date"
                  {...form.register("solved_at")}
                />
                <FieldError
                  message={form.formState.errors.solved_at?.message}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dsa-notes">Notes &amp; Complexity</Label>
                <Textarea
                  id="dsa-notes"
                  rows={3}
                  placeholder="Approach summary, time/space complexity, or edge cases to revisit."
                  {...form.register("notes")}
                />
                <FieldError message={form.formState.errors.notes?.message} />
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
                ) : editingAttempt ? (
                  "Save Changes"
                ) : (
                  "Log Problem"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingAttempt)}
        onOpenChange={(open) => {
          if (!open) setDeletingAttempt(null);
        }}
        title="Delete DSA Attempt"
        itemName={deletingAttempt?.title}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      <DsaInterviewPrepDialog
        key={prepState?.attempt.id ?? "closed"}
        state={prepState}
        onOpenChange={(open) => {
          if (!open) setPrepState(null);
        }}
        onRetry={handleGenerateInterviewPrep}
      />
    </div>
  );
}
