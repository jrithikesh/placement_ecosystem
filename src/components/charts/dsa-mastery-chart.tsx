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
import type {
  DsaAnalyticsSummary,
  DsaTopicMasteryItem,
} from "@/lib/analytics/types";
import { CHART_PALETTE } from "./palette";
import { useIsClient } from "./use-is-client";

interface DsaMasteryChartProps {
  topics: DsaTopicMasteryItem[];
  dsa: DsaAnalyticsSummary;
}

export function DsaMasteryChart({ topics, dsa }: DsaMasteryChartProps) {
  const isClient = useIsClient();

  const visibleTopics =
    dsa.totalAttempted > 0
      ? topics.filter((t) => t.totalAttempts > 0 || t.masteryPercentage > 0)
      : topics.slice(0, 6);

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Topic-Wise DSA Mastery
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Weighted solved score (Easy 1 · Med 2 · Hard 3, target 15 pts)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="rounded-sm border border-[#B7C7AE] bg-[#B7C7AE]/25 px-2 py-0.5 text-[#202923]">
              E {dsa.difficultyDistribution.easy.solved}/
              {dsa.difficultyDistribution.easy.total}
            </span>
            <span className="rounded-sm border border-[#C58A55]/50 bg-[#C58A55]/15 px-2 py-0.5 text-[#202923]">
              M {dsa.difficultyDistribution.medium.solved}/
              {dsa.difficultyDistribution.medium.total}
            </span>
            <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-foreground">
              H {dsa.difficultyDistribution.hard.solved}/
              {dsa.difficultyDistribution.hard.total}
            </span>
          </div>
        </div>

        <div className="mt-4 h-64 w-full min-w-0">
          {dsa.totalAttempted === 0 ? (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-border bg-background/60 px-4 text-center text-xs text-muted-foreground">
              Log DSA problems to visualize topic mastery and difficulty
              balance.
            </div>
          ) : !isClient ? (
            <div className="h-full w-full animate-pulse rounded-sm bg-muted/40" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={visibleTopics}
                margin={{ top: 8, right: 8, left: -18, bottom: 20 }}
              >
                <CartesianGrid
                  stroke={CHART_PALETTE.border}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="topic"
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_PALETTE.border }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: CHART_PALETTE.mutedInk, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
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
                    const row = item.payload as DsaTopicMasteryItem;
                    return [
                      `${value}% (${row.solvedCount}/${row.totalAttempts} solved · ${row.weightedSolvedPoints}/15 pts)`,
                      "Mastery",
                    ];
                  }}
                />
                <Bar dataKey="masteryPercentage" radius={[3, 3, 0, 0]}>
                  {visibleTopics.map((entry) => (
                    <Cell
                      key={entry.topic}
                      fill={
                        entry.masteryPercentage >= 60
                          ? CHART_PALETTE.charcoal
                          : entry.masteryPercentage >= 25
                          ? CHART_PALETTE.sage
                          : CHART_PALETTE.amber
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
