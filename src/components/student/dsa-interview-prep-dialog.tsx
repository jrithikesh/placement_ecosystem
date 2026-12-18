"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { DsaAttemptRow } from "@/types/database";
import type { InterviewPrepNotes } from "@/lib/validators/interview-prep";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface InterviewPrepResultState {
  attempt: DsaAttemptRow;
  notes: InterviewPrepNotes | null;
  cached: boolean;
  isLoading: boolean;
  error: string | null;
}

interface DsaInterviewPrepDialogProps {
  state: InterviewPrepResultState | null;
  onOpenChange: (open: boolean) => void;
  onRetry: (attempt: DsaAttemptRow) => void;
}

export function DsaInterviewPrepDialog({
  state,
  onOpenChange,
  onRetry,
}: DsaInterviewPrepDialogProps) {
  const [revealedVariations, setRevealedVariations] = useState<
    Record<number, boolean>
  >({});
  const [practisedQuestions, setPractisedQuestions] = useState<
    Record<number, boolean>
  >({});
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [scratchpad, setScratchpad] = useState<Record<number, string>>({});

  if (!state) {
    return null;
  }

  const { attempt, notes, cached, isLoading, error } = state;

  function toggleVariationReveal(idx: number) {
    setRevealedVariations((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function toggleQuestionPractised(idx: number) {
    setPractisedQuestions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  const practisedCount = notes
    ? notes.follow_up_questions.filter((_, i) => practisedQuestions[i]).length
    : 0;

  return (
    <Dialog open={Boolean(state)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col border-border bg-[#F5F2EA] p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border bg-card px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#C58A55]/60 bg-[#C58A55]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#202923]">
                <Sparkles className="h-3 w-3 text-[#C58A55]" />
                AI-Generated Interview Prep
              </span>
              {notes && (
                <span
                  className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[11px] ${
                    cached
                      ? "border-[#B7C7AE] bg-[#B7C7AE]/30 text-[#202923]"
                      : "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]"
                  }`}
                >
                  <Database className="h-3 w-3" />
                  {cached ? "Cached Notes Reused" : "Freshly Generated"}
                </span>
              )}
            </div>

            {attempt.problem_url && (
              <a
                href={attempt.problem_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
              >
                Original Problem
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <DialogTitle className="mt-2 text-lg font-semibold text-foreground sm:text-xl">
            {attempt.title}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>{attempt.topic}</span>
            <span>·</span>
            <span>{attempt.difficulty ?? "Difficulty Pending"}</span>
            <span>·</span>
            <span>{attempt.platform}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="space-y-4 rounded-md border border-border bg-card p-6">
              <div className="flex items-center gap-3 text-sm font-medium text-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-[#C58A55]" />
                <span>
                  Transforming &ldquo;{attempt.title}&rdquo; into structured
                  interview preparation...
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Generating core algorithm intuition, complexity trade-offs,
                three distinct interview variations, five targeted follow-ups,
                and edge-case checklists.
              </p>
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="h-20 animate-pulse rounded-sm bg-muted/60" />
                <div className="h-20 animate-pulse rounded-sm bg-muted/60" />
              </div>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="space-y-4 rounded-md border border-destructive/40 bg-destructive/10 p-5"
            >
              <div className="flex items-start gap-2.5 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Could not generate interview preparation
                  </p>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => onRetry(attempt)}
                className="gap-1.5 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Generation
              </Button>
            </div>
          ) : notes ? (
            <>
              {/* A. Core Algorithm Explanation */}
              <section
                aria-label="Core algorithm explanation"
                className="rounded-md border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-[#202923]" />
                    <h3 className="text-sm font-semibold text-foreground">
                      Core Algorithm Explanation
                    </h3>
                  </div>
                  <span className="rounded-sm border border-[#202923] bg-[#202923] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#F5F2EA]">
                    {notes.core_algorithm.pattern}
                  </span>
                </div>

                {/* Complexity & Data Structures Scan Bar */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/20 px-3.5 py-2.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      Time Complexity
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#202923]">
                      {notes.core_algorithm.time_complexity}
                    </p>
                  </div>
                  <div className="rounded-sm border border-[#A9B7C7] bg-[#A9B7C7]/20 px-3.5 py-2.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      Space Complexity
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#202923]">
                      {notes.core_algorithm.space_complexity}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Data Structures:
                  </span>
                  {notes.core_algorithm.data_structures.map((ds) => (
                    <span
                      key={ds}
                      className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {ds}
                    </span>
                  ))}
                </div>

                <div className="mt-4 space-y-3 text-sm leading-relaxed">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Central Idea
                    </p>
                    <p className="mt-1 text-foreground">
                      {notes.core_algorithm.explanation}
                    </p>
                  </div>
                  <div className="rounded-sm border border-border bg-background p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Why It Works
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {notes.core_algorithm.why_it_works}
                    </p>
                  </div>
                </div>
              </section>

              {/* B. Alternative Approaches */}
              {notes.alternative_approaches.length > 0 && (
                <section
                  aria-label="Alternative approaches"
                  className="space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#202923]" />
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Alternative Approaches
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {notes.alternative_approaches.map((alt) => (
                      <article
                        key={alt.name}
                        className="rounded-md border border-border bg-card p-4"
                      >
                        <h4 className="text-sm font-semibold text-foreground">
                          {alt.name}
                        </h4>
                        <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px]">
                          <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-foreground">
                            Time: {alt.time_complexity}
                          </span>
                          <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-foreground">
                            Space: {alt.space_complexity}
                          </span>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                          {alt.explanation}
                        </p>
                        <p className="mt-2 border-t border-border pt-2 text-xs text-foreground">
                          <span className="font-medium">Trade-offs:</span>{" "}
                          {alt.trade_offs}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* C. Interview Variations (Interactive Reveal) */}
              <section aria-label="Interview variations" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#C58A55]" />
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Interview Variations (Attempt Before Revealing)
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {notes.variations.length} variations
                  </span>
                </div>

                <div className="space-y-3">
                  {notes.variations.map((variation, idx) => {
                    const isRevealed = Boolean(revealedVariations[idx]);
                    return (
                      <article
                        key={`${variation.title}-${idx}`}
                        className="rounded-md border border-border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#C58A55]">
                              Variation {idx + 1}
                            </span>
                            <h4 className="text-sm font-semibold text-foreground">
                              {variation.title}
                            </h4>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => toggleVariationReveal(idx)}
                            className="h-7 gap-1.5 text-xs"
                          >
                            {isRevealed ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                Hide Expected Approach
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Reveal Expected Approach
                              </>
                            )}
                          </Button>
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                          {variation.problem_statement}
                        </p>

                        <div className="mt-2.5 rounded-sm border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            What changes:
                          </span>{" "}
                          {variation.what_changes}
                        </div>

                        {isRevealed && (
                          <div className="mt-2.5 rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/20 px-3 py-2.5 text-xs leading-relaxed text-[#202923]">
                            <span className="font-semibold">
                              Expected Direction:
                            </span>{" "}
                            {variation.expected_approach}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* D. Interview Follow-up Questions (Numbered Practice List) */}
              <section
                aria-label="Interview follow-up questions"
                className="rounded-md border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[#202923]" />
                    <h3 className="text-sm font-semibold text-foreground">
                      Interview Follow-Up Questions
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {practisedCount}/{notes.follow_up_questions.length} practised
                  </span>
                </div>

                <ol className="mt-4 space-y-3">
                  {notes.follow_up_questions.map((question, idx) => {
                    const isPractised = Boolean(practisedQuestions[idx]);
                    const isNoteOpen = activeNoteIndex === idx;
                    return (
                      <li
                        key={idx}
                        className={`rounded-sm border p-3.5 transition-colors ${
                          isPractised
                            ? "border-[#B7C7AE] bg-[#B7C7AE]/15"
                            : "border-border bg-background"
                        }`}
                      >
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-2.5 text-sm text-foreground">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-[#202923] font-mono text-[11px] font-medium text-[#F5F2EA]">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{question}</span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setActiveNoteIndex(isNoteOpen ? null : idx)
                              }
                              className="h-7 text-[11px]"
                            >
                              {isNoteOpen ? "Hide Scratchpad" : "Draft Answer"}
                            </Button>
                            <Button
                              type="button"
                              variant={isPractised ? "default" : "outline"}
                              size="sm"
                              onClick={() => toggleQuestionPractised(idx)}
                              className={`h-7 gap-1 text-[11px] ${
                                isPractised
                                  ? "bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
                                  : ""
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {isPractised ? "Practised" : "Mark Practised"}
                            </Button>
                          </div>
                        </div>

                        {isNoteOpen && (
                          <div className="mt-3 border-t border-border pt-2.5">
                            <Textarea
                              rows={2}
                              value={scratchpad[idx] ?? ""}
                              onChange={(e) =>
                                setScratchpad((prev) => ({
                                  ...prev,
                                  [idx]: e.target.value,
                                }))
                              }
                              placeholder="Outline your complexity argument, edge cases, or data structure choice..."
                              className="bg-card text-xs"
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* E. Common Mistakes, Edge Cases & Interview Discussion Points */}
              <section
                aria-label="Common mistakes, edge cases, and interview tips"
                className="grid gap-4 md:grid-cols-2"
              >
                <article className="rounded-md border border-[#C58A55]/50 bg-card p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <ShieldAlert className="h-4 w-4 text-[#C58A55]" />
                    Common Mistakes
                  </div>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                    {notes.common_mistakes.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </article>

                <article className="rounded-md border border-[#A9B7C7] bg-card p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Clock className="h-4 w-4 text-[#202923]" />
                    Critical Edge Cases
                  </div>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                    {notes.edge_cases.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </article>

                <article className="rounded-md border border-[#B7C7AE] bg-card p-4 md:col-span-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Lightbulb className="h-4 w-4 text-[#202923]" />
                    Interview Discussion Points
                  </div>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                    {notes.interview_tips.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </article>
              </section>
            </>
          ) : null}
        </div>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-6 py-3 sm:justify-between">
          <span className="font-mono text-[11px] text-muted-foreground">
            {notes?.model
              ? `AI-generated via ${notes.model}`
              : "AI-generated preparation notes"}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to DSA Tracker
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
