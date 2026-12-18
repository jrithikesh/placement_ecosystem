"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProjectAnalyticsSummary } from "@/lib/analytics/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface ProjectCompletionChartProps {
  projects: ProjectAnalyticsSummary;
}

export function ProjectCompletionChart({
  projects,
}: ProjectCompletionChartProps) {
  const isClient = useIsClient();

  const statusData = [
    {
      label: "Completed",
      count: projects.completedProjects,
      fill: CHART_PALETTE.sage,
    },
    {
      label: "In Progress",
      count: projects.inProgressProjects,
      fill: CHART_PALETTE.amber,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Project Completion &amp; Stack Coverage
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Portfolio build status and documented technologies
            </p>
          </div>
          <span className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/25 px-2 py-0.5 font-mono text-[11px] font-medium text-[#202923]">
            {projects.completionPercentage}% complete
          </span>
        </div>

        <div className="mt-4 h-48 w-full min-w-0">
          {projects.totalProjects === 0 ? (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
              Add engineering projects to visualize completion progress and
              stack coverage.
            </div>
          ) : !isClient ? (
            <div className="h-full w-full animate-pulse rounded-sm bg-muted/40" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusData}
                margin={{ top: 8, right: 12, left: -20, bottom: 4 }}
              >
                <CartesianGrid
                  stroke={CHART_PALETTE.border}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_PALETTE.border }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(32, 41, 35, 0.05)" }}
                  contentStyle={{
                    backgroundColor: "#FAF8F3",
                    borderColor: CHART_PALETTE.border,
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: CHART_PALETTE.charcoal,
                  }}
                />
                <Bar dataKey="count" name="Projects" radius={[3, 3, 0, 0]} barSize={48}>
                  {statusData.map((item) => (
                    <Cell key={item.label} fill={item.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {projects.techCoverage.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Top Technologies &amp; Skills
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {projects.techCoverage.slice(0, 8).map((item) => (
              <span
                key={item.technology}
                className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
              >
                {item.technology}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
