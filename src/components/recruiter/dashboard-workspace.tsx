"use client";

import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Users,
} from "lucide-react";
import type { RecruiterDashboardSummary } from "@/lib/recruiter/types";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { RecruiterPipelineChart } from "@/components/charts/recruiter-pipeline-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RecruiterDashboardWorkspaceProps {
  summary: RecruiterDashboardSummary;
}

export function RecruiterDashboardWorkspace({
  summary,
}: RecruiterDashboardWorkspaceProps) {
  const { company, kpis, pipeline, recentActivity, jobs } = summary;

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow={`${company.name} · ${company.industry}`}
        title="Hiring Pipeline & Talent Intelligence"
        description="Track published campus roles, shortlist evidence-verified applicants, and review recruitment momentum."
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/recruiter/candidates">Discover Talent</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Link href="/recruiter/jobs">Manage Openings</Link>
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Active Openings
            </CardTitle>
            <Briefcase className="h-4 w-4 text-[#C58A55]" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {kpis.activeJobs}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {kpis.draftJobs} draft · {kpis.closedJobs} closed
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Total Applications
            </CardTitle>
            <FileText className="h-4 w-4 text-[#202923]" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {kpis.totalApplications}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Across all company roles
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Shortlisted
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-[#556159]" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {kpis.shortlistedCandidates}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ready for interview rounds
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Awaiting Review
            </CardTitle>
            <Clock className="h-4 w-4 text-[#C58A55]" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {kpis.awaitingReview}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Applied or under initial review
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Chart & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-border bg-card lg:col-span-7">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="text-base font-semibold">
              Hiring Pipeline Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <RecruiterPipelineChart pipeline={pipeline} />
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {pipeline.map((p) => (
                <div
                  key={p.stage}
                  className="rounded-md border border-border/80 bg-secondary/20 px-3 py-2"
                >
                  <p className="text-[11px] text-muted-foreground">{p.stage}</p>
                  <p className="text-lg font-semibold text-foreground">
                    {p.count}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card lg:col-span-5">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="text-base font-semibold">
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {recentActivity.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No recruiting activity yet"
                description="Create your first job opening to start tracking applications and review activity."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href="/recruiter/jobs">Create Opening</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-md border border-border/70 bg-background/60 p-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={item.href}
                        className="block truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Company Openings Overview */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 pb-4">
          <CardTitle className="text-base font-semibold">
            Active &amp; Recent Openings
          </CardTitle>
          <Link
            href="/recruiter/jobs"
            className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4"
          >
            All openings
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="pt-4">
          {jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No job openings created yet"
              description="Define required technologies, eligibility criteria, and openings to begin matching with campus students."
              action={
                <Button asChild size="sm" className="bg-[#202923] text-[#F5F2EA]">
                  <Link href="/recruiter/jobs">Create First Job</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {jobs.slice(0, 6).map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between rounded-md border border-border bg-background/50 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/recruiter/jobs/${job.id}`}
                        className="text-sm font-semibold text-foreground hover:underline"
                      >
                        {job.title}
                      </Link>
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
                    <p className="mt-1 text-xs text-muted-foreground">
                      {job.employment_type} · {job.work_mode} · {job.location}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {job.applicationCount} applicants ({job.shortlistedCount} shortlisted)
                    </span>
                    <Link
                      href={`/recruiter/jobs/${job.id}`}
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      Review Pipeline
                    </Link>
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
