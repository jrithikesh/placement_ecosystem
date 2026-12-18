import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  FolderGit2,
  Inbox,
  Lightbulb,
  Mic,
  Target,
  TrendingUp,
} from "lucide-react";
import type { PlacementDashboardAnalytics } from "@/lib/analytics/types";
import { DsaMasteryChart } from "@/components/charts/dsa-mastery-chart";
import { DsaActivityHeatmap } from "@/components/charts/dsa-activity-heatmap";
import { InterviewTrendChart } from "@/components/charts/interview-trend-chart";
import { AptitudeTrendChart } from "@/components/charts/aptitude-trend-chart";
import { ProjectCompletionChart } from "@/components/charts/project-completion-chart";
import { GoalProgressChart } from "@/components/charts/goal-progress-chart";

interface DashboardViewProps {
  analytics: PlacementDashboardAnalytics;
}

function formatUpdatedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DashboardView({ analytics }: DashboardViewProps) {
  const {
    profileMeta,
    kpis,
    dsa,
    aptitude,
    interviews,
    projects,
    goals,
    topicBreakdown,
    streakHeatmap,
    interviewTrend,
    aptitudeTrend,
    weakAreas,
    recommendations,
    recentActivity,
  } = analytics;

  const updatedLabel = formatUpdatedAt(profileMeta.updatedAt);

  return (
    <div className="space-y-10">
      {/* Section A — Welcome and Overview */}
      <section className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C58A55]">
            Placement Intelligence Overview
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Welcome, {profileMeta.fullName}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>
              {profileMeta.department ?? "Department not yet specified"}
            </span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>
              {profileMeta.graduationYear
                ? `Class of ${profileMeta.graduationYear}`
                : "Graduation year not set"}
            </span>
            {profileMeta.cgpa !== null && (
              <>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="font-mono text-xs text-foreground">
                  CGPA {profileMeta.cgpa.toFixed(2)}
                </span>
              </>
            )}
            {profileMeta.targetRole && (
              <>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="text-foreground">{profileMeta.targetRole}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="inline-flex items-center rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/25 px-2.5 py-1 font-mono text-xs font-medium text-[#202923]">
            {kpis.totalRecords} total{" "}
            {kpis.totalRecords === 1 ? "record" : "records"}
          </span>
          {updatedLabel && (
            <span className="font-mono text-[11px] text-muted-foreground">
              Profile updated {updatedLabel}
            </span>
          )}
        </div>
      </section>

      {/* Empty-state encouragement banner when student has 0 records */}
      {kpis.totalRecords === 0 && (
        <section
          aria-label="Getting started"
          className="flex flex-col gap-4 rounded-md border border-dashed border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <Inbox className="mt-0.5 h-5 w-5 shrink-0 text-[#C58A55]" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                Your analytics workspace is ready
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                No preparation activities are recorded yet. Log your first DSA
                problems, projects, mock interviews, aptitude tests, or goals to
                populate live topic mastery, consistency streaks, and weak-area
                diagnostics.
              </p>
            </div>
          </div>
          <Link
            href="/student/dsa"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#202923] px-4 py-2 text-xs font-medium text-[#F5F2EA] transition-opacity hover:opacity-90"
          >
            Start in DSA Tracker
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* Section B — KPI Cards */}
      <section aria-label="Key performance indicators">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                DSA Solved
              </span>
              <Compass className="h-3.5 w-3.5 text-[#202923]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.dsaSolved}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {kpis.dsaTotalAttempted} logged · {kpis.dsaNeedsRevision} rev
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                DSA Streak
              </span>
              <Flame className="h-3.5 w-3.5 text-[#C58A55]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.currentStreak}d
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              Best {dsa.longestStreak}d · {dsa.activeDaysLast30}d / 30d
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Aptitude Avg
              </span>
              <TrendingUp className="h-3.5 w-3.5 text-[#202923]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.averageAptitudeAccuracy !== null
                ? `${kpis.averageAptitudeAccuracy}%`
                : "—"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {kpis.aptitudeTestsCount}{" "}
              {kpis.aptitudeTestsCount === 1 ? "test" : "tests"} completed
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Interview Avg
              </span>
              <Mic className="h-3.5 w-3.5 text-[#202923]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.averageInterviewScore !== null
                ? `${kpis.averageInterviewScore}`
                : "—"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {kpis.interviewsCount}{" "}
              {kpis.interviewsCount === 1 ? "session" : "sessions"}
              {kpis.interviewScoreDelta !== null
                ? ` · ${kpis.interviewScoreDelta >= 0 ? "+" : ""}${
                    kpis.interviewScoreDelta
                  } Δ`
                : ""}
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Projects
              </span>
              <FolderGit2 className="h-3.5 w-3.5 text-[#202923]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.projectCompletionPercentage}%
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {kpis.completedProjects}/{kpis.totalProjects} completed
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Active Goals
              </span>
              <Target className="h-3.5 w-3.5 text-[#202923]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {kpis.activeGoals}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {kpis.overdueGoals > 0
                ? `${kpis.overdueGoals} overdue`
                : `${goals.completedGoals} completed`}
            </p>
          </div>
        </div>
      </section>

      {/* Section C — Preparation Performance Visualizations */}
      <section aria-label="Preparation performance charts" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Preparation Performance
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Live Database Metrics
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <DsaMasteryChart topics={topicBreakdown} dsa={dsa} />
          <DsaActivityHeatmap
            cells={streakHeatmap}
            currentStreak={dsa.currentStreak}
            longestStreak={dsa.longestStreak}
            activeDaysLast30={dsa.activeDaysLast30}
          />
          <InterviewTrendChart
            trend={interviewTrend}
            averageOverallScore={interviews.averageOverallScore}
          />
          <AptitudeTrendChart
            trend={aptitudeTrend}
            averageAccuracy={aptitude.averageAccuracy}
            avgTimePerQuestion={aptitude.averageTimePerQuestionMinutes}
          />
          <ProjectCompletionChart projects={projects} />
          <GoalProgressChart goals={goals} />
        </div>
      </section>

      {/* Section D — Areas Requiring Attention */}
      <section aria-label="Areas requiring attention" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Areas Requiring Attention
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            {weakAreas.length} {weakAreas.length === 1 ? "flag" : "flags"}
          </span>
        </div>

        {weakAreas.length === 0 ? (
          <div className="flex items-start gap-3 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#202923]" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {kpis.totalRecords === 0
                  ? "No weaknesses flagged yet"
                  : "No critical weak areas flagged across current records"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {kpis.totalRecords === 0
                  ? "Weak-area diagnostics activate automatically once you begin logging DSA attempts, interviews, aptitude tests, and goals."
                  : "Keep logging mock rounds, timed aptitude drills, and DSA revisions to monitor readiness thresholds."}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {weakAreas.slice(0, 8).map((flag) => (
              <article
                key={flag.id}
                className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${
                          flag.severity === "Needs Improvement"
                            ? "text-[#C58A55]"
                            : "text-[#556159]"
                        }`}
                      />
                      <h3 className="text-sm font-semibold text-foreground">
                        {flag.area}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                        flag.severity === "Needs Improvement"
                          ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                          : "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                      }`}
                    >
                      {flag.severity}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {flag.reason}
                  </p>
                  <p className="font-mono text-[11px] text-foreground">
                    {flag.supportingMetric}
                  </p>
                  <p className="text-xs text-[#202923]/85">
                    Next: {flag.suggestedAction}
                  </p>
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <Link
                    href={flag.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                  >
                    Address in module
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section E — Recommended Next Actions & Section F — Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Recommended next actions"
          className="space-y-4 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Recommended Next Actions
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              Deterministic Guidance
            </span>
          </div>

          <div className="space-y-3">
            {recommendations.map((rec) => (
              <article
                key={rec.id}
                className="rounded-md border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#C58A55]" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-foreground">
                        {rec.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {rec.explanation}
                      </p>
                      <p className="font-mono text-[11px] text-[#556159]">
                        Evidence: {rec.supportingEvidence}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                      rec.priority === "High"
                        ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                        : rec.priority === "Medium"
                        ? "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                        : "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]"
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <span className="text-muted-foreground">
                    {rec.suggestedAction}
                  </span>
                  <Link
                    href={rec.href}
                    className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                  >
                    Open {rec.moduleLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-label="Recent activity"
          className="space-y-4 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Recent Activity
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              Latest 8 Entries
            </span>
          </div>

          <div className="rounded-md border border-border bg-card p-5">
            {recentActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Clock className="h-5 w-5 text-[#A9B7C7]" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  No recent activity yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your latest DSA attempts, projects, interviews, tests, and
                  goals will appear here chronologically.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentActivity.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={item.href}
                      className="group flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#C58A55]">
                          {item.moduleLabel}
                        </p>
                        <p className="truncate text-sm font-medium text-foreground group-hover:underline">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.detail}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                        {item.date}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
