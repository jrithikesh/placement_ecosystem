"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  FolderGit2,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Swords,
  Timer,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type {
  ArenaRoundNumber,
  ClientArenaSessionView,
  RoundEvaluationResult,
} from "@/lib/interview-arena/types";
import type { ProjectRow } from "@/types/database";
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

interface InterviewArenaWorkspaceProps {
  initialSessions: ClientArenaSessionView[];
  initialSelectedSessionId?: string | null;
  studentProjects: ProjectRow[];
}

const ROUND_META: Array<{
  num: ArenaRoundNumber;
  title: string;
  durationMin: number;
  summary: string;
}> = [
  {
    num: 1,
    title: "Aptitude",
    durationMin: 6,
    summary: "Timed Quantitative, Logical & Verbal MCQs with validated keys.",
  },
  {
    num: 2,
    title: "DSA",
    durationMin: 12,
    summary: "Coding problem, approach reasoning & asymptotic complexity.",
  },
  {
    num: 3,
    title: "Technical",
    durationMin: 8,
    summary: "Core CS concepts: DBMS, OS, Networks, OOP & fundamentals.",
  },
  {
    num: 4,
    title: "Project Defence",
    durationMin: 8,
    summary: "Architecture, trade-offs & challenges on your recorded project.",
  },
  {
    num: 5,
    title: "HR & Behavioural",
    durationMin: 6,
    summary: "Clarity, STAR reasoning & professional engineering judgement.",
  },
];

function formatTimer(secondsRemaining: number): string {
  const clamped = Math.max(0, Math.floor(secondsRemaining));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewArenaWorkspace({
  initialSessions,
  initialSelectedSessionId,
  studentProjects,
}: InterviewArenaWorkspaceProps) {
  const router = useRouter();
  const [sessions, setSessions] =
    useState<ClientArenaSessionView[]>(initialSessions);

  const defaultSelected =
    (initialSelectedSessionId
      ? initialSessions.find((s) => s.id === initialSelectedSessionId)
      : null) ??
    initialSessions.find((s) => s.status === "in_progress") ??
    null;

  const [activeSession, setActiveSession] =
    useState<ClientArenaSessionView | null>(defaultSelected);
  const [viewingRound, setViewingRound] = useState<ArenaRoundNumber>(
    defaultSelected?.currentRound ?? 1
  );

  // Per-round interactive draft states initialized when activeSession switches
  const [r1Index, setR1Index] = useState(0);
  const [r1Answers, setR1Answers] = useState<Record<string, number>>(
    defaultSelected?.round1.draftAnswers ?? {}
  );
  const [r2Draft, setR2Draft] = useState(
    defaultSelected?.round2.draftAnswer ?? {
      language: "TypeScript",
      code: "",
      explanation: "",
      timeComplexity: "",
      spaceComplexity: "",
    }
  );
  const [r3Answers, setR3Answers] = useState<Record<string, string>>(
    defaultSelected?.round3.draftAnswers ?? {}
  );
  const [r4Answers, setR4Answers] = useState<Record<string, string>>(
    defaultSelected?.round4.draftAnswers ?? {}
  );
  const [r5Answers, setR5Answers] = useState<Record<string, string>>(
    defaultSelected?.round5.draftAnswers ?? {}
  );

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [switchingProject, setSwitchingProject] = useState(false);
  const [abandonDialogOpen, setAbandonDialogOpen] = useState(false);
  const [abandoning, setAbandoning] = useState(false);

  function loadSessionIntoState(session: ClientArenaSessionView) {
    setActiveSession(session);
    setViewingRound(session.currentRound);
    setR1Index(0);
    setR1Answers(session.round1.submittedAnswers ?? session.round1.draftAnswers ?? {});
    setR2Draft(
      session.round2.submittedAnswer ??
        session.round2.draftAnswer ?? {
          language: "TypeScript",
          code: "",
          explanation: "",
          timeComplexity: "",
          spaceComplexity: "",
        }
    );
    setR3Answers(session.round3.submittedAnswers ?? session.round3.draftAnswers ?? {});
    setR4Answers(session.round4.submittedAnswers ?? session.round4.draftAnswers ?? {});
    setR5Answers(session.round5.submittedAnswers ?? session.round5.draftAnswers ?? {});

    const roundElapsedMap: Record<ArenaRoundNumber, number> = {
      1: session.round1.draftElapsedSeconds ?? 0,
      2: session.round2.draftElapsedSeconds ?? 0,
      3: session.round3.draftElapsedSeconds ?? 0,
      4: session.round4.draftElapsedSeconds ?? 0,
      5: session.round5.draftElapsedSeconds ?? 0,
    };
    setElapsedSeconds(roundElapsedMap[session.currentRound] ?? 0);
  }

  function upsertSessionInHistory(updated: ClientArenaSessionView) {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      if (exists) {
        return prev.map((s) => (s.id === updated.id ? updated : s));
      }
      return [updated, ...prev];
    });
  }

  // Round countdown/elapsed timer while round is unsubmitted and session is in_progress
  const activeRoundEvaluation = activeSession
    ? ({
        1: activeSession.round1.evaluation,
        2: activeSession.round2.evaluation,
        3: activeSession.round3.evaluation,
        4: activeSession.round4.evaluation,
        5: activeSession.round5.evaluation,
      }[viewingRound] ?? null)
    : null;

  const currentRoundTimeLimit = activeSession
    ? {
        1: activeSession.round1.timeLimitSeconds,
        2: activeSession.round2.timeLimitSeconds,
        3: activeSession.round3.timeLimitSeconds,
        4: activeSession.round4.timeLimitSeconds,
        5: activeSession.round5.timeLimitSeconds,
      }[viewingRound]
    : 360;

  const isTimerActive = Boolean(
    activeSession &&
      activeSession.status === "in_progress" &&
      viewingRound === activeSession.currentRound &&
      !activeRoundEvaluation &&
      !submitting
  );

  useEffect(() => {
    if (!isTimerActive) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerActive]);

  // Warn before accidentally closing tab during an active simulation
  useEffect(() => {
    if (!activeSession || activeSession.status !== "in_progress") return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [activeSession]);

  async function handleStartOrResume() {
    setStarting(true);
    try {
      const res = await apiFetch<{
        resumed: boolean;
        session: ClientArenaSessionView;
      }>("/api/interview-arena/sessions", {
        method: "POST",
      });

      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to launch Interview Arena session.");
        return;
      }

      upsertSessionInHistory(res.data.session);
      loadSessionIntoState(res.data.session);
      if (res.data.resumed) {
        toast.info("Resumed your active Interview Arena session.");
      } else {
        toast.success("Interview Arena simulation started. Round 1 begins now.");
      }
      router.refresh();
    } finally {
      setStarting(false);
    }
  }

  async function handleSaveDraft(silent = false) {
    if (!activeSession || activeSession.status !== "in_progress") return;
    const payloadByRound: Record<ArenaRoundNumber, unknown> = {
      1: r1Answers,
      2: r2Draft,
      3: r3Answers,
      4: r4Answers,
      5: r5Answers,
    };

    setSavingDraft(true);
    try {
      const res = await apiFetch<ClientArenaSessionView>(
        `/api/interview-arena/sessions/${activeSession.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "save_draft",
            roundNumber: viewingRound,
            elapsedSeconds,
            payload: payloadByRound[viewingRound],
          }),
        }
      );
      if (res.error || !res.data) {
        if (!silent) toast.error(res.error ?? "Failed to save draft.");
        return;
      }
      upsertSessionInHistory(res.data);
      setActiveSession(res.data);
      if (!silent) toast.success("Draft answers saved safely.");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleSelectRound4Project(projectId: string) {
    if (!activeSession || activeSession.round4.evaluation) return;
    setSwitchingProject(true);
    try {
      const res = await apiFetch<ClientArenaSessionView>(
        `/api/interview-arena/sessions/${activeSession.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "select_project",
            projectId: projectId === "none" ? null : projectId,
          }),
        }
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to load project defence questions.");
        return;
      }
      upsertSessionInHistory(res.data);
      setActiveSession(res.data);
      setR4Answers({});
      toast.success("Updated Project Defence questions for selected project.");
    } finally {
      setSwitchingProject(false);
    }
  }

  async function handleSubmitRound(roundNum: ArenaRoundNumber) {
    if (!activeSession || submitting) return;
    const timedOut = elapsedSeconds >= currentRoundTimeLimit;

    let bodyPayload: Record<string, unknown> = {
      roundNumber: roundNum,
      elapsedSeconds,
      timedOut,
    };

    if (roundNum === 1) {
      bodyPayload = { ...bodyPayload, answers: r1Answers };
    } else if (roundNum === 2) {
      bodyPayload = {
        ...bodyPayload,
        language: r2Draft.language,
        code: r2Draft.code,
        explanation: r2Draft.explanation,
        timeComplexity: r2Draft.timeComplexity,
        spaceComplexity: r2Draft.spaceComplexity,
      };
    } else if (roundNum === 3) {
      bodyPayload = { ...bodyPayload, answers: r3Answers };
    } else if (roundNum === 4) {
      bodyPayload = {
        ...bodyPayload,
        selectedProjectId: activeSession.round4.selectedProjectId,
        answers: r4Answers,
      };
    } else if (roundNum === 5) {
      bodyPayload = { ...bodyPayload, answers: r5Answers };
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<ClientArenaSessionView>(
        `/api/interview-arena/sessions/${activeSession.id}/round`,
        {
          method: "POST",
          body: JSON.stringify(bodyPayload),
        }
      );

      if (res.error || !res.data) {
        toast.error(res.error ?? `Failed to evaluate Round ${roundNum}.`);
        return;
      }

      upsertSessionInHistory(res.data);
      setActiveSession(res.data);
      // Keep viewingRound on the submitted round so the student reads its feedback
      setViewingRound(roundNum);
      if (res.data.status === "completed") {
        toast.success(
          `Interview complete! Overall score: ${res.data.overallScore}/100.`
        );
      } else {
        toast.success(`Round ${roundNum} evaluated.`);
      }
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAbandonSession() {
    if (!activeSession) return;
    setAbandoning(true);
    try {
      const res = await apiFetch<ClientArenaSessionView>(
        `/api/interview-arena/sessions/${activeSession.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ action: "abandon" }),
        }
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to abandon session.");
        return;
      }
      upsertSessionInHistory(res.data);
      setAbandonDialogOpen(false);
      setActiveSession(null);
      toast.info("Interview session marked as abandoned.");
      router.refresh();
    } finally {
      setAbandoning(false);
    }
  }

  const completedSessions = sessions.filter(
    (s) => s.status === "completed" && s.overallScore !== null
  );
  const inProgressSession = sessions.find((s) => s.status === "in_progress");
  const bestScore =
    completedSessions.length > 0
      ? Math.max(...completedSessions.map((s) => s.overallScore ?? 0))
      : null;
  const latestScore =
    completedSessions.length > 0 ? completedSessions[0].overallScore : null;

  // =========================================================================
  // VIEW A: COMPLETED PERFORMANCE REPORT
  // =========================================================================
  if (
    activeSession &&
    activeSession.status === "completed" &&
    activeSession.performanceReport
  ) {
    const report = activeSession.performanceReport;
    const roundEvals: RoundEvaluationResult[] = [
      activeSession.round1.evaluation!,
      activeSession.round2.evaluation!,
      activeSession.round3.evaluation!,
      activeSession.round4.evaluation!,
      activeSession.round5.evaluation!,
    ].filter(Boolean);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveSession(null)}
          >
            Back to Interview Arena Lobby
          </Button>
          <span className="font-mono text-xs text-muted-foreground">
            Completed {new Date(report.completedAt).toLocaleString()} ·{" "}
            {Math.max(1, Math.round(report.totalDurationSeconds / 60))} min
          </span>
        </div>

        <ModuleHeader
          eyebrow="Five-Round AI Placement Report"
          title={`${report.overallScore}/100 — ${report.performanceCategory}`}
          description="Consolidated 5-round assessment integrating deterministic aptitude accuracy and AI-assisted technical, DSA, project, and HR rubrics."
          action={
            <Button
              type="button"
              onClick={handleStartOrResume}
              disabled={starting}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              {starting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              Start Another Simulation
            </Button>
          }
        />

        <div className="rounded-md border border-[#A9B7C7]/70 bg-[#A9B7C7]/15 px-4 py-3 text-xs text-[#202923]">
          <strong>Assessment Disclosure:</strong> {report.assessmentDisclaimer}
        </div>

        {/* 5 Round Score Strip */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {report.roundScores.map((r) => (
            <Card key={r.roundNumber} className="border-border bg-card">
              <CardHeader className="pb-1.5">
                <CardTitle className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Round {r.roundNumber} · {r.roundTitle}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-foreground">
                  {r.score}/100
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {r.evaluationMode === "deterministic"
                    ? "Deterministic Key"
                    : r.evaluationMode === "ai_assisted"
                      ? "AI-Assisted Rubric"
                      : "Fallback Structural"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Strongest / Weakest Analysis */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-[#B7C7AE] bg-[#B7C7AE]/15">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Award className="h-4 w-4 text-[#202923]" />
                Strength Analysis · Strongest: Round{" "}
                {report.strongestRound.roundNumber} (
                {report.strongestRound.score}/100)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-foreground">
                  Top Evaluation Dimensions
                </p>
                <ul className="mt-1 space-y-1 text-muted-foreground">
                  {report.strongestDimensions.map((d, idx) => (
                    <li key={idx}>• {d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  Demonstrated Strengths
                </p>
                <ul className="mt-1 space-y-1 text-muted-foreground">
                  {report.demonstratedStrengths.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#C58A55]/50 bg-[#C58A55]/10">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-[#C58A55]" />
                Improvement Focus · Weakest: Round{" "}
                {report.weakestRound.roundNumber} ({report.weakestRound.score}
                /100)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-foreground">
                  Specific Knowledge Gaps
                </p>
                <ul className="mt-1 space-y-1 text-muted-foreground">
                  {report.knowledgeGaps.map((g, idx) => (
                    <li key={idx}>• {g}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Linked Recommendations */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle className="text-base font-semibold">
              Next Actionable Steps Across Modules
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 md:grid-cols-2">
            {report.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-md border border-border bg-background/60 p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {rec.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {rec.reason}
                  </p>
                </div>
                <div className="mt-3">
                  <Link
                    href={rec.href}
                    className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4"
                  >
                    Open {rec.moduleLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Detailed Round Breakdowns */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle className="text-base font-semibold">
              Round-by-Round Evaluation Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {roundEvals.map((ev) => (
              <div
                key={ev.roundNumber}
                className="rounded-md border border-border/80 bg-background/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    Round {ev.roundNumber}: {ev.roundTitle}
                  </p>
                  <Badge className="bg-[#202923] text-[#F5F2EA]">
                    {ev.score}/100
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ev.detailedFeedback}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ev.rubric.map((r) => (
                    <Badge key={r.criterion} variant="outline" className="text-xs">
                      {r.criterion}: {r.score}/100
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: ACTIVE IN-PROGRESS 5-ROUND SIMULATION
  // =========================================================================
  if (activeSession && activeSession.status === "in_progress") {
    const remainingSeconds = Math.max(0, currentRoundTimeLimit - elapsedSeconds);
    const currentRoundMeta = ROUND_META.find((m) => m.num === viewingRound)!;

    const roundEvalsMap: Record<ArenaRoundNumber, RoundEvaluationResult | undefined> = {
      1: activeSession.round1.evaluation,
      2: activeSession.round2.evaluation,
      3: activeSession.round3.evaluation,
      4: activeSession.round4.evaluation,
      5: activeSession.round5.evaluation,
    };

    const currentEval = roundEvalsMap[viewingRound];
    const isLockedCompletedRound = Boolean(currentEval);

    return (
      <div className="space-y-6">
        {/* Session Header & Timer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-[#202923] px-4 py-3 text-[#F5F2EA]">
          <div className="flex items-center gap-3">
            <Swords className="h-4 w-4 text-[#C58A55]" />
            <div>
              <p className="text-sm font-semibold">
                Round {viewingRound} of 5 · {currentRoundMeta.title}
              </p>
              <p className="text-[11px] text-[#A9B7C7]">
                Solo AI Placement Simulation · Session Saved Automatically
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs ${
                remainingSeconds <= 60 && !currentEval
                  ? "border-[#C58A55] bg-[#C58A55]/25 text-[#F5F2EA]"
                  : "border-[#F5F2EA]/25 bg-[#F5F2EA]/10 text-[#F5F2EA]"
              }`}
            >
              <Timer className="h-3.5 w-3.5 text-[#C58A55]" />
              {currentEval
                ? "Round Evaluated"
                : `${formatTimer(remainingSeconds)} remaining`}
            </div>

            {!currentEval && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={savingDraft}
                onClick={() => handleSaveDraft(false)}
                className="border-[#F5F2EA]/25 bg-transparent text-xs text-[#F5F2EA] hover:bg-[#F5F2EA]/10"
              >
                {savingDraft ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                )}
                Save Draft
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAbandonDialogOpen(true)}
              className="border-[#F5F2EA]/25 bg-transparent text-xs text-[#F5F2EA] hover:bg-destructive/30"
            >
              Abandon
            </Button>
          </div>
        </div>

        {/* 5-Round Progress Stepper */}
        <div className="grid grid-cols-5 gap-2">
          {ROUND_META.map((r) => {
            const evalDone = Boolean(roundEvalsMap[r.num]);
            const isCurrent = viewingRound === r.num;
            const canSelect = evalDone || r.num === activeSession.currentRound;
            return (
              <button
                key={r.num}
                type="button"
                disabled={!canSelect}
                onClick={() => {
                  if (canSelect) setViewingRound(r.num);
                }}
                className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                  isCurrent
                    ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                    : evalDone
                      ? "border-[#B7C7AE] bg-[#B7C7AE]/20 text-[#202923]"
                      : canSelect
                        ? "border-border bg-card text-foreground"
                        : "cursor-not-allowed border-border/50 bg-muted/40 text-muted-foreground opacity-60"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>R{r.num}</span>
                  {evalDone && <CheckCircle2 className="h-3 w-3" />}
                </div>
                <p className="mt-0.5 truncate text-xs font-medium">{r.title}</p>
              </button>
            );
          })}
        </div>

        {/* ROUND EVALUATION RESULT PANEL (shown after submission) */}
        {currentEval && (
          <Card className="border-[#B7C7AE] bg-[#B7C7AE]/15">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Round {viewingRound} Evaluation Result
                </p>
                <CardTitle className="text-lg font-semibold">
                  Score: {currentEval.score}/100 · {currentEval.roundTitle}
                </CardTitle>
              </div>
              {viewingRound < 5 ? (
                <Button
                  type="button"
                  onClick={() => {
                    const next = (viewingRound + 1) as ArenaRoundNumber;
                    setViewingRound(next);
                    setElapsedSeconds(0);
                  }}
                  className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                >
                  Proceed to Round {viewingRound + 1}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              <p className="rounded-sm border border-border/70 bg-background/70 px-3 py-2 text-muted-foreground">
                {currentEval.evaluationNotice}
              </p>
              <p className="text-sm leading-relaxed text-foreground">
                {currentEval.detailedFeedback}
              </p>

              <div className="flex flex-wrap gap-2">
                {currentEval.rubric.map((r) => (
                  <Badge
                    key={r.criterion}
                    variant="outline"
                    className="bg-background text-xs"
                  >
                    {r.criterion}: {r.score}/100
                  </Badge>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="font-semibold text-foreground">Strengths</p>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {currentEval.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    Areas to Improve
                  </p>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {currentEval.weaknesses.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {currentEval.questionFeedback &&
                currentEval.questionFeedback.length > 0 && (
                  <div className="space-y-2 border-t border-border/60 pt-3">
                    <p className="font-semibold text-foreground">
                      Question-by-Question Review &amp; Explanations
                    </p>
                    {currentEval.questionFeedback.map((qf, idx) => (
                      <div
                        key={qf.questionId}
                        className="rounded-md border border-border/70 bg-background/80 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-foreground">
                            Q{idx + 1}. {qf.prompt}
                          </p>
                          {qf.isCorrect !== undefined &&
                            (qf.isCorrect ? (
                              <Badge className="bg-[#202923] text-[#F5F2EA]">
                                Correct
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-destructive">
                                Missed
                              </Badge>
                            ))}
                        </div>
                        {qf.modelAnswer && (
                          <p className="mt-1 text-foreground">
                            <strong>Model Answer:</strong> {qf.modelAnswer}
                          </p>
                        )}
                        <p className="mt-1 text-muted-foreground">
                          {qf.explanation}
                        </p>
                        {qf.misconceptionNote && (
                          <p className="mt-1 text-[#C58A55]">
                            Note: {qf.misconceptionNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
            </CardContent>
          </Card>
        )}

        {/* ROUND 1 — APTITUDE */}
        {viewingRound === 1 && (
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
              <div>
                <CardTitle className="text-base font-semibold">
                  Round 1 — Timed Aptitude Assessment
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Answer all {activeSession.round1.questions.length} curated
                  Quantitative, Logical &amp; Verbal questions.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeSession.round1.questions.map((q, idx) => {
                  const answered = typeof r1Answers[q.id] === "number";
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setR1Index(idx)}
                      className={`h-7 w-7 rounded-sm border font-mono text-xs ${
                        r1Index === idx
                          ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                          : answered
                            ? "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]"
                            : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {(() => {
                const q = activeSession.round1.questions[r1Index];
                if (!q) return null;
                return (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{q.section}</Badge>
                      <Badge variant="secondary">{q.difficulty}</Badge>
                      <span className="text-xs text-muted-foreground">
                        Question {r1Index + 1} of{" "}
                        {activeSession.round1.questions.length}
                      </span>
                    </div>

                    <p className="text-base font-medium leading-relaxed text-foreground">
                      {q.prompt}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = r1Answers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 text-sm transition-colors ${
                              selected
                                ? "border-[#202923] bg-[#202923]/5 font-medium"
                                : "border-border bg-background hover:bg-secondary/30"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`r1-${q.id}`}
                              disabled={isLockedCompletedRound}
                              checked={selected}
                              onChange={() =>
                                setR1Answers((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }))
                              }
                              className="h-4 w-4 accent-[#202923]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={r1Index === 0}
                          onClick={() => setR1Index((i) => Math.max(0, i - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={
                            r1Index >= activeSession.round1.questions.length - 1
                          }
                          onClick={() =>
                            setR1Index((i) =>
                              Math.min(
                                activeSession.round1.questions.length - 1,
                                i + 1
                              )
                            )
                          }
                        >
                          Next Question
                        </Button>
                      </div>

                      {!isLockedCompletedRound && (
                        <Button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSubmitRound(1)}
                          className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                        >
                          {submitting && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Submit Round 1 (
                          {Object.keys(r1Answers).length}/
                          {activeSession.round1.questions.length} answered)
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {/* ROUND 2 — DSA CODING & COMPLEXITY */}
        {viewingRound === 2 && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="border-border bg-card lg:col-span-5">
              <CardHeader className="border-b border-border/70 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {activeSession.round2.problem.topic}
                  </Badge>
                  <Badge variant="secondary">
                    {activeSession.round2.problem.difficulty}
                  </Badge>
                </div>
                <CardTitle className="mt-2 flex items-center gap-2 text-lg font-semibold">
                  <Code2 className="h-4 w-4 text-[#C58A55]" />
                  {activeSession.round2.problem.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 text-sm">
                <p className="leading-relaxed text-foreground">
                  {activeSession.round2.problem.statement}
                </p>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Constraints
                  </p>
                  <ul className="mt-1.5 space-y-1 font-mono text-xs text-muted-foreground">
                    {activeSession.round2.problem.constraints.map((c, i) => (
                      <li key={i}>• {c}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Examples
                  </p>
                  {activeSession.round2.problem.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-md border border-border/80 bg-background/70 p-2.5 font-mono text-xs"
                    >
                      <p>Input: {ex.input}</p>
                      <p>Output: {ex.output}</p>
                      {ex.note && (
                        <p className="mt-1 font-sans text-muted-foreground">
                          {ex.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {activeSession.round2.problem.referenceApproach && (
                  <div className="rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/15 p-3 text-xs">
                    <p className="font-semibold text-foreground">
                      Reference Optimal Approach (
                      {activeSession.round2.problem.expectedTimeComplexity} ·{" "}
                      {activeSession.round2.problem.expectedSpaceComplexity})
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {activeSession.round2.problem.referenceApproach}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border bg-card lg:col-span-7">
              <CardHeader className="border-b border-border/70 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base font-semibold">
                    Solution &amp; Complexity Reasoning
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px]">
                    AI-Reviewed (Not Executed)
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Language</Label>
                    <Select
                      disabled={isLockedCompletedRound}
                      value={r2Draft.language}
                      onValueChange={(v) =>
                        setR2Draft((prev) => ({ ...prev, language: v }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["TypeScript", "Python", "Java", "C++", "Pseudocode"].map(
                          (lang) => (
                            <SelectItem key={lang} value={lang}>
                              {lang}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="r2-time">Time Complexity</Label>
                    <Input
                      id="r2-time"
                      disabled={isLockedCompletedRound}
                      value={r2Draft.timeComplexity}
                      onChange={(e) =>
                        setR2Draft((prev) => ({
                          ...prev,
                          timeComplexity: e.target.value,
                        }))
                      }
                      placeholder="e.g. O(n)"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="r2-space">Space Complexity</Label>
                    <Input
                      id="r2-space"
                      disabled={isLockedCompletedRound}
                      value={r2Draft.spaceComplexity}
                      onChange={(e) =>
                        setR2Draft((prev) => ({
                          ...prev,
                          spaceComplexity: e.target.value,
                        }))
                      }
                      placeholder="e.g. O(min(n, m))"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="r2-code">Algorithm / Code Solution</Label>
                  <Textarea
                    id="r2-code"
                    rows={8}
                    disabled={isLockedCompletedRound}
                    value={r2Draft.code}
                    onChange={(e) =>
                      setR2Draft((prev) => ({ ...prev, code: e.target.value }))
                    }
                    className="font-mono text-xs"
                    placeholder="Write clean code or structured pseudocode here..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="r2-expl">
                    Approach, Data Structures &amp; Edge Cases Explanation
                  </Label>
                  <Textarea
                    id="r2-expl"
                    rows={4}
                    disabled={isLockedCompletedRound}
                    value={r2Draft.explanation}
                    onChange={(e) =>
                      setR2Draft((prev) => ({
                        ...prev,
                        explanation: e.target.value,
                      }))
                    }
                    placeholder="Explain why your data structure works, key invariant, and edge cases handled..."
                  />
                </div>

                {!isLockedCompletedRound && (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSubmitRound(2)}
                      className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                    >
                      {submitting && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      Submit Round 2 for Review
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ROUND 3 — TECHNICAL CORE CS */}
        {viewingRound === 3 && (
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Cpu className="h-4 w-4 text-[#C58A55]" />
                Round 3 — Core CS &amp; Technical Fundamentals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 pt-5">
              {activeSession.round3.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-md border border-border/80 bg-background/50 p-4"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{q.subject}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Question {idx + 1} of {activeSession.round3.questions.length}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {q.prompt}
                  </p>
                  <Textarea
                    rows={4}
                    disabled={isLockedCompletedRound}
                    value={r3Answers[q.id] ?? ""}
                    onChange={(e) =>
                      setR3Answers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder="Write a structured, technically precise answer..."
                  />
                </div>
              ))}

              {!isLockedCompletedRound && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitRound(3)}
                    className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                  >
                    {submitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Submit Round 3 Answers
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ROUND 4 — PROJECT DEFENCE */}
        {viewingRound === 4 && (
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/70 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <FolderGit2 className="h-4 w-4 text-[#C58A55]" />
                    Round 4 — Project Defence
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Questions are generated directly from your selected
                    portfolio project&apos;s recorded description and tech stack.
                  </p>
                </div>

                {studentProjects.length > 0 && !isLockedCompletedRound && (
                  <div className="w-72">
                    <Label className="mb-1 block text-xs">
                      Select Project to Defend
                    </Label>
                    <Select
                      disabled={switchingProject}
                      value={activeSession.round4.selectedProjectId ?? "none"}
                      onValueChange={handleSelectRound4Project}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {studentProjects.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.title} ({p.status})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              <div className="rounded-md border border-border bg-secondary/25 p-4 text-xs">
                <p className="font-semibold text-foreground">
                  Active Project: {activeSession.round4.selectedProjectTitle}
                </p>
                {activeSession.round4.selectedProjectDescription && (
                  <p className="mt-1 text-muted-foreground">
                    {activeSession.round4.selectedProjectDescription}
                  </p>
                )}
                {activeSession.round4.selectedProjectTechStack.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeSession.round4.selectedProjectTechStack.map((t) => (
                      <Badge key={t} variant="outline" className="text-[11px]">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {switchingProject ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating project-specific defence questions...
                </div>
              ) : (
                activeSession.round4.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-md border border-border/80 bg-background/50 p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{q.focusArea}</Badge>
                      <span className="text-xs text-muted-foreground">
                        Question {idx + 1} of{" "}
                        {activeSession.round4.questions.length}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {q.prompt}
                    </p>
                    <Textarea
                      rows={4}
                      disabled={isLockedCompletedRound}
                      value={r4Answers[q.id] ?? ""}
                      onChange={(e) =>
                        setR4Answers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Explain architectural decisions, constraints, and real trade-offs you implemented..."
                    />
                  </div>
                ))
              )}

              {!isLockedCompletedRound && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={submitting || switchingProject}
                    onClick={() => handleSubmitRound(4)}
                    className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                  >
                    {submitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Submit Project Defence
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ROUND 5 — HR & BEHAVIOURAL */}
        {viewingRound === 5 && (
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <MessageSquare className="h-4 w-4 text-[#C58A55]" />
                Round 5 — HR &amp; Behavioural Interview
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Use concise STAR structure (Situation, Task, Action, measurable
                Result). Evaluation assesses communication clarity and
                judgement only.
              </p>
            </CardHeader>
            <CardContent className="space-y-5 pt-5">
              {activeSession.round5.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-md border border-border/80 bg-background/50 p-4"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{q.competency}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Question {idx + 1} of {activeSession.round5.questions.length}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {q.prompt}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Focus: {q.whatInterviewersLookFor}
                  </p>
                  <Textarea
                    rows={4}
                    disabled={isLockedCompletedRound}
                    value={r5Answers[q.id] ?? ""}
                    onChange={(e) =>
                      setR5Answers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder="Write a clear, honest example illustrating situation, action taken, and outcome..."
                  />
                </div>
              ))}

              {!isLockedCompletedRound && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitRound(5)}
                    className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                  >
                    {submitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Finish Simulation &amp; Generate Report
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Abandon Confirmation Dialog */}
        <Dialog open={abandonDialogOpen} onOpenChange={setAbandonDialogOpen}>
          <DialogContent className="bg-[#F5F2EA] text-[#202923]">
            <DialogHeader>
              <DialogTitle>Abandon active Interview Arena session?</DialogTitle>
              <DialogDescription>
                Completed rounds remain recorded for transparency, but this
                simulation will be marked as Abandoned and will not contribute to
                your completed interview average.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAbandonDialogOpen(false)}
              >
                Continue Interview
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={abandoning}
                onClick={handleAbandonSession}
              >
                {abandoning ? "Abandoning..." : "Confirm Abandon"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // =========================================================================
  // VIEW C: INTERVIEW ARENA LOBBY & HISTORY
  // =========================================================================
  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Five-Round Campus Simulation"
        title="Interview Arena"
        description="Complete a structured solo AI placement assessment spanning Aptitude, DSA, Technical Core CS, Project Defence, and HR."
        action={
          <Button
            type="button"
            disabled={starting}
            onClick={handleStartOrResume}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            {starting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 text-[#C58A55]" />
            )}
            {inProgressSession
              ? `Resume Simulation (Round ${inProgressSession.currentRound})`
              : "Start 5-Round Interview"}
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Estimated Duration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-foreground">~40 mins</p>
            <p className="mt-1 text-xs text-muted-foreground">
              5 timed rounds · auto-saved drafts
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Best Arena Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-foreground">
              {bestScore !== null ? `${bestScore}/100` : "No Attempts"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {completedSessions.length} completed simulation
              {completedSessions.length === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Latest Simulation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-foreground">
              {latestScore !== null ? `${latestScore}/100` : "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Equal-weighted average across Rounds 1–5
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 5-Round Architecture Cards */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="text-base font-semibold">
            Five-Round Assessment Format &amp; Rubrics
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 md:grid-cols-5">
          {ROUND_META.map((r) => (
            <div
              key={r.num}
              className="rounded-md border border-border/80 bg-background/60 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C58A55]">
                  Round {r.num}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {r.durationMin}m
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {r.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {r.summary}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Instructions & Safeguards */}
      <div className="flex items-start gap-3 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 px-4 py-3 text-xs text-[#202923]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Evaluation Transparency:</strong> Round 1 Aptitude is scored
          deterministically against verified answer keys. Rounds 2–5 are
          AI-assisted rubric assessments validated on the server (DSA
          submissions are reviewed for algorithm and complexity reasoning without
          automated code execution).
        </p>
      </div>

      {/* Previous Attempts History */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="text-base font-semibold">
            Interview Arena History ({sessions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {sessions.length === 0 ? (
            <EmptyState
              icon={Swords}
              title="No Interview Arena sessions recorded yet"
              description="Launch your first 5-round simulation to receive round-by-round rubric scores and actionable readiness recommendations."
              action={
                <Button
                  type="button"
                  onClick={handleStartOrResume}
                  disabled={starting}
                  size="sm"
                  className="bg-[#202923] text-[#F5F2EA]"
                >
                  Start First Simulation
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border/80 bg-background/60 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    {s.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 text-[#556159]" />
                    ) : s.status === "abandoned" ? (
                      <XCircle className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Clock className="h-4 w-4 text-[#C58A55]" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Solo 5-Round Simulation ·{" "}
                        {s.status === "completed"
                          ? `Overall ${s.overallScore}/100`
                          : s.status === "in_progress"
                            ? `Paused at Round ${s.currentRound}`
                            : "Abandoned"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Started {new Date(s.startedAt).toLocaleString()} ·{" "}
                        {Math.max(1, Math.round(s.totalDurationSeconds / 60))}{" "}
                        min
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize text-xs">
                      {s.status.replace("_", " ")}
                    </Badge>
                    {(s.status === "completed" || s.status === "in_progress") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => loadSessionIntoState(s)}
                      >
                        {s.status === "in_progress" ? "Resume" : "View Report"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
