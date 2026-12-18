"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import type { GoalRow } from "@/types/database";
import type {
  RecoveryActionItem,
  RiskDimensionCategory,
  RiskRecoveryReport,
} from "@/lib/risk-recovery/types";
import type { RiskNarrative } from "@/lib/validators/risk-recovery";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { ModuleHeader } from "@/components/layout/module-header";
import { RiskDimensionsChart } from "@/components/charts/risk-dimensions-chart";

interface RiskRecoveryWorkspaceProps {
  initialReport: RiskRecoveryReport;
}

function riskBadgeClass(category: RiskDimensionCategory): string {
  switch (category) {
    case "Low":
      return "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]";
    case "Moderate":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "High":
      return "border-[#C58A55] bg-[#C58A55]/25 text-[#202923]";
    case "Critical":
      return "border-[#202923] bg-[#202923] text-[#F5F2EA]";
    case "Insufficient Data":
      return "border-border bg-background text-muted-foreground";
  }
}

function confidenceBadgeClass(
  label: RiskRecoveryReport["dataConfidenceLabel"]
): string {
  switch (label) {
    case "High":
      return "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]";
    case "Moderate":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "Low":
      return "border-[#C58A55]/60 bg-[#C58A55]/15 text-[#202923]";
  }
}

function addDaysIso(baseDateIso: string, days: number): string {
  const ms = Date.parse(`${baseDateIso}T00:00:00Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function RiskRecoveryWorkspace({
  initialReport,
}: RiskRecoveryWorkspaceProps) {
  const router = useRouter();
  const [report, setReport] = useState<RiskRecoveryReport>(initialReport);
  const [existingGoalTitles, setExistingGoalTitles] = useState<string[]>(
    initialReport.existingGoalTitles
  );
  const [addingGoalId, setAddingGoalId] = useState<string | null>(null);

  const [narrative, setNarrative] = useState<RiskNarrative | null>(null);
  const [narrativeLoading, setNarrativeLoading] = useState(false);
  const [narrativeError, setNarrativeError] = useState<string | null>(null);

  async function handleConvertToGoal(action: RecoveryActionItem) {
    const normalized = action.suggestedGoal.title.toLowerCase().trim();
    const exists = existingGoalTitles.some(
      (t) => t.toLowerCase().trim() === normalized
    );
    if (exists) {
      toast.info("This recovery milestone is already tracked in Goals.");
      return;
    }

    setAddingGoalId(action.id);
    try {
      const created = await apiRequest<GoalRow>("/api/goals", {
        method: "POST",
        body: JSON.stringify({
          title: action.suggestedGoal.title,
          category: action.suggestedGoal.category,
          target_value: action.suggestedGoal.targetValue,
          current_value: 0,
          deadline: addDaysIso(
            report.generatedAtDate,
            action.suggestedGoal.deadlineDays
          ),
          status: "Active",
        }),
      });
      setExistingGoalTitles((prev) => [...prev, created.title]);

      const refreshed = await apiRequest<RiskRecoveryReport>(
        "/api/risk-recovery"
      );
      setReport(refreshed);
      toast.success(`Added "${created.title}" to Goals`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create recovery goal"
      );
    } finally {
      setAddingGoalId(null);
    }
  }

  async function handleGenerateNarrative() {
    setNarrativeLoading(true);
    setNarrativeError(null);
    try {
      const res = await apiRequest<RiskNarrative>(
        "/api/risk-recovery/narrative",
        { method: "POST" }
      );
      setNarrative(res);
      toast.success("AI recovery interpretation generated");
    } catch (err) {
      setNarrativeError(
        err instanceof Error
          ? err.message
          : "AI recovery summary is unavailable right now."
      );
    } finally {
      setNarrativeLoading(false);
    }
  }

  function renderHorizonColumn(
    title: string,
    subtitle: string,
    actions: RecoveryActionItem[]
  ) {
    return (
      <div className="flex flex-col rounded-md border border-border bg-card p-5">
        <div className="border-b border-border pb-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              {actions.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>

        {actions.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <CheckCircle2 className="h-5 w-5 text-[#556159]" />
            <p className="mt-2 text-xs text-muted-foreground">
              No urgent actions queued in this horizon.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {actions.map((action) => {
              const inGoals =
                action.completionStatus !== "Not Started" ||
                existingGoalTitles.some(
                  (t) =>
                    t.toLowerCase().trim() ===
                    action.suggestedGoal.title.toLowerCase()
                );

              return (
                <article
                  key={action.id}
                  className="rounded-sm border border-border bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                        action.priority === "High"
                          ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                          : action.priority === "Medium"
                          ? "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                          : "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]"
                      }`}
                    >
                      {action.priority}
                    </span>
                    <span className="rounded-sm border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {action.completionStatus}
                    </span>
                  </div>

                  <h4 className="mt-2 text-sm font-semibold text-foreground">
                    {action.title}
                  </h4>
                  <p className="mt-1 font-mono text-[11px] text-[#556159]">
                    Target: {action.target}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {action.reason}
                  </p>
                  <p className="mt-1.5 text-xs text-foreground">
                    <span className="font-medium">Expected impact:</span>{" "}
                    {action.expectedImprovement}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                    <Link
                      href={action.moduleHref}
                      className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                    >
                      {action.moduleLabel}
                      <ArrowRight className="h-3 w-3" />
                    </Link>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={inGoals || addingGoalId === action.id}
                      onClick={() => handleConvertToGoal(action)}
                      className="h-7 gap-1 text-[11px]"
                    >
                      {addingGoalId === action.id ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Adding...
                        </>
                      ) : action.completionStatus === "Completed" ? (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-[#556159]" />
                          Completed
                        </>
                      ) : inGoals ? (
                        <>
                          <Target className="h-3 w-3 text-[#556159]" />
                          In Goals
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" />
                          Add as Goal
                        </>
                      )}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <ModuleHeader
        eyebrow="Proactive Preparation Support"
        title="Risk & Recovery Intelligence"
        description="Evidence-based preparation risk assessment across DSA, technical proof, aptitude, mock interviews, consistency, and target role alignment—paired with a practical recovery plan."
        action={
          <Button
            type="button"
            variant="outline"
            disabled={narrativeLoading}
            onClick={handleGenerateNarrative}
            className="gap-2 border-[#C58A55]/70 bg-card text-foreground hover:bg-[#C58A55]/15"
          >
            {narrativeLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#C58A55]" />
                Generating Summary...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#C58A55]" />
                Generate AI Recovery Summary
              </>
            )}
          </Button>
        }
      />

      {/* Optional AI Summary */}
      {(narrative || narrativeError) && (
        <section
          aria-label="AI Recovery Interpretation"
          className="rounded-md border border-border bg-card p-5"
        >
          {narrativeError ? (
            <div className="flex items-start gap-2.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  AI recovery summary unavailable right now
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {narrativeError} All deterministic risk scores and recovery
                  actions remain operational below.
                </p>
              </div>
            </div>
          ) : narrative ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C58A55]" />
                  <h2 className="text-sm font-semibold text-foreground">
                    AI Recovery Interpretation
                  </h2>
                </div>
                <span className="rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/25 px-2 py-0.5 font-mono text-[11px] text-[#202923]">
                  Grounded in Deterministic Risk Scores
                </span>
              </div>
              <div className="grid gap-4 text-xs leading-relaxed md:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Risk Overview
                  </p>
                  <p className="mt-1 text-foreground">
                    {narrative.risk_summary}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Key Gaps Explained
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {narrative.top_gaps_explained}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Constructive Guidance
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {narrative.recovery_guidance}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* A. Preparation Health Overview */}
      <section
        aria-label="Preparation health overview"
        className="space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            A · Preparation Health Overview
          </h2>
          {report.targetRoleName && (
            <span className="font-mono text-xs text-muted-foreground">
              Aligned against: {report.targetRoleName}
            </span>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-md border border-border bg-card p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Overall Preparation Risk
                </p>
                <p className="mt-2 font-mono text-4xl font-semibold text-foreground">
                  {report.hasSufficientEvidence
                    ? `${report.overallRiskScore}/100`
                    : "—"}
                </p>
              </div>
              <span
                className={`rounded-sm border px-2.5 py-1 font-mono text-xs font-medium ${riskBadgeClass(
                  report.hasSufficientEvidence
                    ? report.overallRiskCategory
                    : "Insufficient Data"
                )}`}
              >
                {report.hasSufficientEvidence
                  ? `${report.overallRiskCategory} Risk`
                  : "Insufficient Data"}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] ${confidenceBadgeClass(
                  report.dataConfidenceLabel
                )}`}
              >
                Data Confidence: {report.dataConfidenceLabel} (
                {report.dataConfidenceScore}%)
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {report.healthSummary}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-md border border-[#B7C7AE] bg-card p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-[#202923]" />
                Strongest Areas
              </div>
              {report.strongestAreas.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  No low-risk pillars established yet. Building consistent DSA,
                  aptitude, or project records will surface strengths here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {report.strongestAreas.map((area) => (
                    <li
                      key={area.key}
                      className="flex items-center justify-between rounded-sm border border-border bg-background px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-foreground">
                        {area.label}
                      </span>
                      <span className="font-mono text-[#202923]">
                        {area.riskScore}/100 ({area.riskCategory})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-md border border-[#C58A55]/60 bg-card p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldAlert className="h-4 w-4 text-[#C58A55]" />
                Most Urgent Improvement Areas
              </div>
              {report.urgentAreas.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {report.hasSufficientEvidence
                    ? "No elevated risk dimensions detected across current preparation evidence."
                    : "Record baseline preparation data across modules to detect priority gaps."}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {report.urgentAreas.map((area) => (
                    <li
                      key={area.key}
                      className="flex items-center justify-between rounded-sm border border-border bg-background px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-foreground">
                        {area.label}
                      </span>
                      <span className="font-mono text-[#C58A55]">
                        {area.riskScore}/100 ({area.riskCategory})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* B. Risk Breakdown */}
      <section aria-label="Risk breakdown" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            B · Six-Dimension Risk Breakdown
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Missing evidence is never treated as poor performance
          </span>
        </div>

        <RiskDimensionsChart dimensions={report.dimensions} />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {report.dimensions.map((dim) => (
            <article
              key={dim.key}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {dim.label}
                  </h3>
                  <span
                    className={`shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${riskBadgeClass(
                      dim.riskCategory
                    )}`}
                  >
                    {dim.riskScore !== null
                      ? `${dim.riskScore}/100 · ${dim.riskCategory}`
                      : "Insufficient Data"}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                  {dim.explanation}
                </p>

                {dim.supportingEvidence.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-border pt-2.5 font-mono text-[11px] text-foreground">
                    {dim.supportingEvidence.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-2.5 font-mono text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Last activity: {dim.lastActivityDate ?? "None recorded"}
                </span>
                <span>Weight {Math.round(dim.weight * 100)}%</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* C. Priority Interventions */}
      <section aria-label="Priority interventions" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            C · Priority Interventions
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Targeted High-Impact Actions
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {report.interventions.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <span
                    className={`shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                      item.priority === "High"
                        ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                        : "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                    }`}
                  >
                    {item.priority}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Why:</span>{" "}
                  {item.whyRecommended}
                </p>
                <p className="text-xs leading-relaxed text-foreground">
                  <span className="font-medium">Expected improvement:</span>{" "}
                  {item.expectedImprovement}
                </p>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <Link
                  href={item.moduleHref}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                >
                  Open {item.moduleLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* D. Recovery Roadmap */}
      <section aria-label="Recovery roadmap" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#C58A55]" />
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              D · Phased Recovery Roadmap
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            Convert any step to track in Goals
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {renderHorizonColumn(
            "Immediate Actions",
            "High-leverage cleanups for the next 24–72 hours",
            report.roadmap.immediate
          )}
          {renderHorizonColumn(
            "This Week",
            "Focused 7-day drills to stabilize weak dimensions",
            report.roadmap.thisWeek
          )}
          {renderHorizonColumn(
            "Next 30 Days",
            "Sustained portfolio builds and readiness milestones",
            report.roadmap.next30Days
          )}
        </div>
      </section>
    </div>
  );
}
