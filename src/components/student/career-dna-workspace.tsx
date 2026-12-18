"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Dna,
  Info,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import type { CareerPreferencesRow, GoalRow } from "@/types/database";
import type {
  CareerDnaReport,
  CareerRoadmapAction,
  RoleMatchResult,
} from "@/lib/career-dna/types";
import type { CareerDnaNarrative } from "@/lib/validators/career-dna";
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
import { ModuleHeader } from "@/components/layout/module-header";
import { CareerDnaDimensionsChart } from "@/components/charts/career-dna-dimensions-chart";

interface CareerDnaWorkspaceProps {
  initialReport: CareerDnaReport;
}

function dimensionBadgeClass(
  status: CareerDnaReport["dimensions"][number]["status"]
): string {
  switch (status) {
    case "Strong":
      return "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]";
    case "Developing":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "Needs Work":
      return "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]";
    case "Insufficient Data":
      return "border-border bg-background text-muted-foreground";
  }
}

function confidenceBadgeClass(label: RoleMatchResult["confidenceLabel"]): string {
  switch (label) {
    case "High":
      return "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]";
    case "Moderate":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "Low":
      return "border-[#C58A55]/60 bg-[#C58A55]/15 text-[#202923]";
  }
}

function gapSeverityClass(severity: RoleMatchResult["skillGapSeverity"]): string {
  switch (severity) {
    case "Low":
      return "border-[#B7C7AE] bg-[#B7C7AE]/25 text-[#202923]";
    case "Moderate":
      return "border-[#A9B7C7] bg-[#A9B7C7]/25 text-[#202923]";
    case "High":
      return "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]";
  }
}

function splitTagInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function addDaysIso(baseDateIso: string, days: number): string {
  const ms = Date.parse(`${baseDateIso}T00:00:00Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function CareerDnaWorkspace({
  initialReport,
}: CareerDnaWorkspaceProps) {
  const router = useRouter();
  const [report, setReport] = useState<CareerDnaReport>(initialReport);
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    initialReport.topMatches[0]?.roleId ?? initialReport.allRoles[0]?.roleId ?? "sde"
  );
  const [showAllRoles, setShowAllRoles] = useState(false);

  // Career Preferences state
  const [preferredRoles, setPreferredRoles] = useState<string[]>(
    initialReport.preferences?.preferred_roles ?? []
  );
  const [areasInput, setAreasInput] = useState<string>(
    (initialReport.preferences?.areas_of_interest ?? []).join(", ")
  );
  const [techInput, setTechInput] = useState<string>(
    (initialReport.preferences?.preferred_technologies ?? []).join(", ")
  );
  const [directionInput, setDirectionInput] = useState<string>(
    initialReport.preferences?.career_direction ?? ""
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Goal conversion state
  const [existingGoalTitles, setExistingGoalTitles] = useState<string[]>(
    initialReport.existingGoalTitles
  );
  const [addingGoalId, setAddingGoalId] = useState<string | null>(null);

  // Optional Gemini narrative state
  const [narrative, setNarrative] = useState<CareerDnaNarrative | null>(null);
  const [narrativeLoading, setNarrativeLoading] = useState(false);
  const [narrativeError, setNarrativeError] = useState<string | null>(null);

  const selectedRole = useMemo(() => {
    return (
      report.allRoles.find((r) => r.roleId === selectedRoleId) ??
      report.allRoles[0]
    );
  }, [report.allRoles, selectedRoleId]);

  const displayedRoles = showAllRoles ? report.allRoles : report.topMatches;

  function togglePreferredRole(roleName: string) {
    setPreferredRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((item) => item !== roleName)
        : [...prev, roleName]
    );
  }

  async function handleSavePreferences(event: React.FormEvent) {
    event.preventDefault();
    setSavingPrefs(true);
    try {
      const saved = await apiRequest<CareerPreferencesRow>(
        "/api/career-dna/preferences",
        {
          method: "PUT",
          body: JSON.stringify({
            preferred_roles: preferredRoles,
            areas_of_interest: splitTagInput(areasInput),
            preferred_technologies: splitTagInput(techInput),
            career_direction: directionInput.trim() || null,
          }),
        }
      );

      const refreshed = await apiRequest<CareerDnaReport>("/api/career-dna");
      setReport(refreshed);
      setPreferredRoles(saved.preferred_roles ?? []);
      toast.success("Career preferences saved");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save career preferences"
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleConvertActionToGoal(action: CareerRoadmapAction) {
    const normalizedTitle = action.suggestedGoal.title.toLowerCase();
    const alreadyExists = existingGoalTitles.some(
      (t) => t.toLowerCase().trim() === normalizedTitle
    );
    if (alreadyExists) {
      toast.info("This roadmap goal is already in your Goals module.");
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
      toast.success(`Added "${created.title}" to Goals`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add goal"
      );
    } finally {
      setAddingGoalId(null);
    }
  }

  async function handleGenerateNarrative() {
    setNarrativeLoading(true);
    setNarrativeError(null);
    try {
      const res = await apiRequest<CareerDnaNarrative>(
        "/api/career-dna/narrative",
        { method: "POST" }
      );
      setNarrative(res);
      toast.success("AI career interpretation generated");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "AI career interpretation is temporarily unavailable.";
      setNarrativeError(message);
    } finally {
      setNarrativeLoading(false);
    }
  }

  return (
    <div className="space-y-10">
      <ModuleHeader
        eyebrow="Evidence-Based Career Profiling"
        title="Career DNA"
        description="Deterministic role matching and gap analysis grounded strictly in your verified projects, solved DSA problems, aptitude drills, and mock interview evaluations."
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
                Generating Brief...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#C58A55]" />
                Generate AI Career Brief
              </>
            )}
          </Button>
        }
      />

      {/* Optional AI Narrative Panel (only when triggered; page works 100% deterministically without it) */}
      {(narrative || narrativeError) && (
        <section
          aria-label="AI Career Interpretation"
          className="rounded-md border border-border bg-card p-5"
        >
          {narrativeError ? (
            <div className="flex items-start gap-2.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  AI interpretation unavailable right now
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {narrativeError} All deterministic Career DNA scores and role
                  rankings remain fully operational below.
                </p>
              </div>
            </div>
          ) : narrative ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C58A55]" />
                  <h2 className="text-sm font-semibold text-foreground">
                    AI Career Interpretation
                  </h2>
                </div>
                <span className="rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/25 px-2 py-0.5 font-mono text-[11px] text-[#202923]">
                  Grounded in Recorded Evidence
                </span>
              </div>
              <div className="grid gap-4 text-xs leading-relaxed sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Executive Summary
                  </p>
                  <p className="mt-1 text-foreground">
                    {narrative.executive_summary}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Strength Synthesis
                  </p>
                  <p className="mt-1 text-foreground">
                    {narrative.strength_synthesis}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Role Strategy
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {narrative.role_strategy}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Priority Gap Focus
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {narrative.gap_focus_note}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Section 1 — Career Identity */}
      <section aria-label="Career Identity" className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            1 · Career Identity &amp; Five Evidence Dimensions
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            As of {report.generatedAtDate}
          </span>
        </div>

        <div className="rounded-md border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <Dna className="mt-0.5 h-5 w-5 shrink-0 text-[#C58A55]" />
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-foreground">
                {report.identityHeadline}
              </h3>
              <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {report.identitySummary}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {report.dimensions.map((dim) => (
              <article
                key={dim.key}
                className="flex flex-col justify-between rounded-sm border border-border bg-background p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground">
                      {dim.label}
                    </p>
                    <span
                      className={`shrink-0 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] ${dimensionBadgeClass(
                        dim.status
                      )}`}
                    >
                      {dim.status}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
                    {dim.score !== null ? `${dim.score}/100` : "—"}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {dim.summary}
                  </p>
                </div>
                {dim.evidencePoints.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
                    {dim.evidencePoints.slice(0, 2).map((pt) => (
                      <li key={pt} className="truncate" title={pt}>
                        · {pt}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <CareerDnaDimensionsChart dimensions={report.dimensions} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-md border border-[#B7C7AE] bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-[#202923]" />
                Demonstrated Skills (Project-Backed)
              </div>
              {report.evidenceClassification.demonstratedSkills.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No project-backed technologies recorded yet. Profile skills
                  alone do not count as demonstrated.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {report.evidenceClassification.demonstratedSkills.map(
                    (skill) => (
                      <span
                        key={skill}
                        className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/25 px-2 py-0.5 font-mono text-[11px] text-[#202923]"
                      >
                        {skill}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="rounded-md border border-[#C58A55]/60 bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Info className="h-4 w-4 text-[#C58A55]" />
                Self-Reported Only (Needs Project Proof)
              </div>
              {report.evidenceClassification.selfReportedSkills.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No unverified self-reported skills pending project evidence.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {report.evidenceClassification.selfReportedSkills.map(
                    (item) => (
                      <span
                        key={item.skillName}
                        className="rounded-sm border border-[#C58A55]/60 bg-[#C58A55]/15 px-2 py-0.5 font-mono text-[11px] text-[#202923]"
                      >
                        {item.skillName} ({item.proficiency})
                      </span>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="rounded-md border border-border bg-card p-5 sm:col-span-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Assessed Abilities &amp; Inferred Strengths
              </p>
              {report.evidenceClassification.assessedAbilities.length === 0 &&
              report.evidenceClassification.inferredStrengths.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Complete DSA problems, aptitude drills, or mock interviews to
                  establish assessed abilities.
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {report.evidenceClassification.assessedAbilities.map(
                    (item) => (
                      <span
                        key={item}
                        className="rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/25 px-2.5 py-1 font-mono text-[11px] text-[#202923]"
                      >
                        {item}
                      </span>
                    )
                  )}
                  {report.evidenceClassification.inferredStrengths.map(
                    (item) => (
                      <span
                        key={item}
                        className="rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground"
                      >
                        {item}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 — Career Compatibility (Top 5 Matches) */}
      <section aria-label="Career Compatibility" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              2 · Career Compatibility ({showAllRoles ? "All 10 Roles" : "Top 5 Roles"})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Compatibility reflects alignment on observed evidence; Evidence
              Confidence reflects how much data backs that score.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAllRoles((prev) => !prev)}
          >
            {showAllRoles ? "Show Top 5" : "View All 10 Roles"}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayedRoles.map((role, idx) => {
            const isSelected = selectedRole?.roleId === role.roleId;
            return (
              <article
                key={role.roleId}
                className={`flex flex-col justify-between rounded-md border bg-card p-5 transition-colors ${
                  isSelected
                    ? "border-[#202923] ring-1 ring-[#202923]"
                    : "border-border"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#C58A55]">
                          Rank #{idx + 1}
                        </span>
                        {role.matchesUserPreference && (
                          <span className="rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/30 px-1.5 py-0.5 font-mono text-[10px] text-[#202923]">
                            Preferred
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-foreground">
                        {role.roleName}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-2xl font-semibold text-foreground">
                        {role.compatibilityScore}%
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        Compatibility
                      </p>
                    </div>
                  </div>

                  {/* Separate Confidence & Gap Severity indicators */}
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] ${confidenceBadgeClass(
                        role.confidenceLabel
                      )}`}
                    >
                      Confidence: {role.confidenceLabel} ({role.evidenceConfidence}%)
                    </span>
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] ${gapSeverityClass(
                        role.skillGapSeverity
                      )}`}
                    >
                      Gap: {role.skillGapSeverity}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {role.explanation}
                  </p>

                  {role.topMatchingStrengths.length > 0 && (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Top Matching Strengths
                      </p>
                      <ul className="mt-1 space-y-0.5 text-xs text-foreground">
                        {role.topMatchingStrengths.slice(0, 3).map((s) => (
                          <li key={s}>· {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {role.missingRequiredSkills.length > 0 && (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#C58A55]">
                        Missing Required Skills
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {role.missingRequiredSkills.join(" · ")}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setSelectedRoleId(role.roleId);
                      document
                        .getElementById("role-gap-analysis")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`w-full justify-center gap-1.5 text-xs ${
                      isSelected
                        ? "bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                        : ""
                    }`}
                  >
                    {isSelected
                      ? "Inspecting in Gap Analysis"
                      : "Analyze Role Gaps"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3 — Detailed Role Gap Analysis */}
      {selectedRole && (
        <section
          id="role-gap-analysis"
          aria-label="Role Gap Analysis"
          className="space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                3 · Detailed Role Gap Analysis
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Inspect demonstrated skills, unverified listings, missing
                requirements, and dimension gaps per role.
              </p>
            </div>
            <div className="w-full sm:w-72">
              <Select
                value={selectedRole.roleId}
                onValueChange={setSelectedRoleId}
              >
                <SelectTrigger aria-label="Select role for gap analysis">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {report.allRoles.map((role) => (
                    <SelectItem key={role.roleId} value={role.roleId}>
                      {role.roleName} ({role.compatibilityScore}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-6">
            <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {selectedRole.roleName}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {selectedRole.description}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 font-mono text-xs">
                <span className="rounded-sm border border-[#202923] bg-[#202923] px-2.5 py-1 text-[#F5F2EA]">
                  Compatibility: {selectedRole.compatibilityScore}%
                </span>
                <span
                  className={`rounded-sm border px-2.5 py-1 ${confidenceBadgeClass(
                    selectedRole.confidenceLabel
                  )}`}
                >
                  Confidence: {selectedRole.confidenceLabel} (
                  {selectedRole.evidenceConfidence}%)
                </span>
                <span
                  className={`rounded-sm border px-2.5 py-1 ${gapSeverityClass(
                    selectedRole.skillGapSeverity
                  )}`}
                >
                  Gap Severity: {selectedRole.skillGapSeverity}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Demonstrated */}
              <div className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/15 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#202923]">
                  <CheckCircle2 className="h-4 w-4" />
                  Skills Already Demonstrated
                </p>
                {selectedRole.demonstratedMatches.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    None of this role&apos;s skills have project implementation
                    evidence yet.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs text-foreground">
                    {selectedRole.demonstratedMatches.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Self-reported but not demonstrated */}
              <div className="rounded-sm border border-[#C58A55]/60 bg-[#C58A55]/10 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#202923]">
                  <AlertTriangle className="h-4 w-4 text-[#C58A55]" />
                  Listed, Not Yet Demonstrated
                </p>
                {selectedRole.selfReportedMatches.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No role skills sit in self-reported-only status.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs text-foreground">
                    {selectedRole.selfReportedMatches.map((s) => (
                      <li key={s}>· {s} (needs project proof)</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Missing required skills */}
              <div className="rounded-sm border border-border bg-background p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <AlertCircle className="h-4 w-4 text-[#C58A55]" />
                  Missing Required Skills
                </p>
                {selectedRole.missingRequiredSkills.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    All required skills for this role have recorded evidence.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {selectedRole.missingRequiredSkills.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Weak Assessment Dimensions */}
              <div className="rounded-sm border border-border bg-background p-4 md:col-span-1 lg:col-span-2">
                <p className="text-xs font-semibold text-foreground">
                  Weak or Unassessed Dimensions
                </p>
                {selectedRole.weakDimensions.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    All five dimensions meet baseline expectations for this role.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                    {selectedRole.weakDimensions.map((dim) => (
                      <li key={dim.dimension}>
                        <span className="font-medium text-foreground">
                          {dim.dimension}:
                        </span>{" "}
                        {dim.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Project Experience Gaps */}
              <div className="rounded-sm border border-border bg-background p-4">
                <p className="text-xs font-semibold text-foreground">
                  Project Experience Gaps
                </p>
                {selectedRole.projectGaps.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Project depth aligns with this role&apos;s baseline.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                    {selectedRole.projectGaps.map((gap) => (
                      <li key={gap}>· {gap}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 4 — Career Development Roadmap & Section 5 — Career Preferences */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Career Development Roadmap"
          className="space-y-4 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              4 · Career Development Roadmap
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              Actionable &amp; Goal-Linkable
            </span>
          </div>

          <div className="space-y-3">
            {report.roadmap.map((action) => {
              const goalAlreadyExists = existingGoalTitles.some(
                (t) =>
                  t.toLowerCase().trim() ===
                  action.suggestedGoal.title.toLowerCase()
              );

              return (
                <article
                  key={action.id}
                  className="rounded-md border border-border bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            action.priority === "High"
                              ? "border-[#C58A55] bg-[#C58A55]/20 text-[#202923]"
                              : "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                          }`}
                        >
                          {action.priority} Priority
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          Target: {action.suggestedTargetLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {action.title}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">Why:</span>{" "}
                    {action.reason}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Expected benefit:
                    </span>{" "}
                    {action.expectedBenefit}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <Link
                      href={action.moduleHref}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                    >
                      Open {action.moduleLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        goalAlreadyExists || addingGoalId === action.id
                      }
                      onClick={() => handleConvertActionToGoal(action)}
                      className="h-7 gap-1.5 text-xs"
                    >
                      {addingGoalId === action.id ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Adding...
                        </>
                      ) : goalAlreadyExists ? (
                        <>
                          <Target className="h-3 w-3 text-[#556159]" />
                          Already in Goals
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
        </section>

        <section
          aria-label="Career Preferences"
          className="space-y-4 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              5 · Career Preferences
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              Non-Scoring Signal
            </span>
          </div>

          <form
            onSubmit={handleSavePreferences}
            className="space-y-4 rounded-md border border-border bg-card p-5"
          >
            <div className="flex items-start gap-2 rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/15 p-3 text-xs text-[#202923]">
              <Compass className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Preferences highlight matching roles and focus your roadmap—they
                never inflate objective compatibility scores.
              </span>
            </div>

            <div className="space-y-2">
              <Label>Preferred Job Roles</Label>
              <div className="flex flex-wrap gap-1.5">
                {report.allRoles.map((role) => {
                  const selected = preferredRoles.includes(role.roleName);
                  return (
                    <button
                      key={role.roleId}
                      type="button"
                      onClick={() => togglePreferredRole(role.roleName)}
                      className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                        selected
                          ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                          : "border-border bg-background text-foreground hover:bg-secondary"
                      }`}
                    >
                      {role.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pref-areas">
                Areas of Interest (comma-separated)
              </Label>
              <Input
                id="pref-areas"
                type="text"
                value={areasInput}
                onChange={(e) => setAreasInput(e.target.value)}
                placeholder="Distributed Systems, Applied AI, Developer Tools"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pref-tech">
                Technologies You Want to Work With
              </Label>
              <Input
                id="pref-tech"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="TypeScript, Go, PostgreSQL, Docker"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pref-direction">Preferred Career Direction</Label>
              <Textarea
                id="pref-direction"
                rows={3}
                value={directionInput}
                onChange={(e) => setDirectionInput(e.target.value)}
                placeholder="e.g., Backend-heavy Full-Stack engineering in product startups."
              />
            </div>

            <Button
              type="submit"
              disabled={savingPrefs}
              className="w-full justify-center gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              {savingPrefs ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Preferences...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Career Preferences
                </>
              )}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
