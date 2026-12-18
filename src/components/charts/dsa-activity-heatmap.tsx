"use client";

import type { StreakHeatmapCell } from "@/lib/analytics/types";

interface DsaActivityHeatmapProps {
  cells: StreakHeatmapCell[];
  currentStreak: number;
  longestStreak: number;
  activeDaysLast30: number;
}

function levelClass(level: StreakHeatmapCell["level"]): string {
  switch (level) {
    case 0:
      return "bg-[#EFECE2] border-[#DCD6C8]";
    case 1:
      return "bg-[#B7C7AE]/55 border-[#B7C7AE]";
    case 2:
      return "bg-[#B7C7AE] border-[#96AC8B]";
    case 3:
      return "bg-[#4A5B50] border-[#39483E]";
    case 4:
      return "bg-[#202923] border-[#202923]";
  }
}

export function DsaActivityHeatmap({
  cells,
  currentStreak,
  longestStreak,
  activeDaysLast30,
}: DsaActivityHeatmapProps) {
  // Group 84 days into 12 columns (weeks) of 7 days
  const weeks: StreakHeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-md border border-border bg-card p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              DSA Solving Consistency (12 Weeks)
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Daily distinct solved problems across the past 84 days
            </p>
          </div>
          <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
            {activeDaysLast30} active days (30d)
          </span>
        </div>

        <div className="mt-5 overflow-x-auto pb-1">
          <div className="inline-grid grid-flow-col gap-1.5">
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} className="grid grid-rows-7 gap-1.5">
                {week.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.count} solved`}
                    aria-label={`${cell.date}: ${cell.count} solved`}
                    className={`h-4 w-4 rounded-[2px] border ${levelClass(
                      cell.level
                    )}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
        <div className="flex items-center gap-4 font-mono text-[11px] text-muted-foreground">
          <span>
            Current:{" "}
            <strong className="text-foreground">{currentStreak}d</strong>
          </span>
          <span>
            Longest:{" "}
            <strong className="text-foreground">{longestStreak}d</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[2px] border border-[#DCD6C8] bg-[#EFECE2]" />
          <span className="h-3 w-3 rounded-[2px] border border-[#B7C7AE] bg-[#B7C7AE]/55" />
          <span className="h-3 w-3 rounded-[2px] border border-[#96AC8B] bg-[#B7C7AE]" />
          <span className="h-3 w-3 rounded-[2px] border border-[#39483E] bg-[#4A5B50]" />
          <span className="h-3 w-3 rounded-[2px] border border-[#202923] bg-[#202923]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
