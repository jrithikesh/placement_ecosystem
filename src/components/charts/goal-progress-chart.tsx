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
import type { GoalAnalyticsSummary, GoalProgressItem } from "@/lib/analytics/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface GoalProgressChartProps {
  goals: GoalAnalyticsSummary;
}

function statusColor(status: GoalProgressItem["effectiveStatus"]): string {
  switch (status) {
    case "Completed":
      return CHART_PALETTE.sage;
    case "Overdue":
      return CHART_PALETTE.amber;
    case "Active":
      return CHART_PALETTE.charcoal;
  }
}

export function GoalProgressChart({ goals }: GoalProgressChartProps) {
  const isClient = useIsClient();

  const chartData = goals.items.slice(0, 6).map((item) => ({
    ...item,
    shortTitle:
      item.title.length > 26 ? `${item.title.slice(0, 24)}…` : item.title,
  }));

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Goal Progress Overview
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Milestone completion across Active, Completed, and Overdue targets
            </p>
          </div>
          <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
            Overall: {goals.overallProgressPercentage}%
          </span>
        </div>

        <div className="mt-4 h-48 w-full min-w-0">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
              Create preparation goals to visualize milestone progress and
              deadlines.
            </div>
          ) : !isClient ? (
            <div className="h-full w-full animate-pulse rounded-sm bg-muted/40" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  stroke={CHART_PALETTE.border}
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  unit="%"
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortTitle"
                  width={130}
                  tick={{ fill: CHART_PALETTE.charcoal, fontSize: 11 }}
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
                  formatter={(value, _name, item) => {
                    const row = item.payload as GoalProgressItem;
                    return [
                      `${value}% (${row.currentValue}/${row.targetValue} · ${row.effectiveStatus})`,
                      row.title,
                    ];
                  }}
                />
                <Bar dataKey="progressPercentage" radius={[0, 3, 3, 0]} barSize={18}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={statusColor(entry.effectiveStatus)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
        <span>
          Active: <strong className="text-foreground">{goals.activeGoals}</strong>
        </span>
        <span>
          Completed:{" "}
          <strong className="text-foreground">{goals.completedGoals}</strong>
        </span>
        <span>
          Overdue:{" "}
          <strong className="text-[#C58A55]">{goals.overdueGoals}</strong>
        </span>
      </div>
    </div>
  );
}
