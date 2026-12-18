import Link from "next/link";
import { Award, ArrowRight } from "lucide-react";
import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { InterviewsWorkspace } from "@/components/student/interviews-workspace";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const instant = false;

export default async function StudentInterviewsPage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const [{ data }, { data: arenaData }] = await Promise.all([
    supabase
      .from("mock_interviews")
      .select("*")
      .eq("student_id", user.id)
      .order("interview_date", { ascending: false }),
    supabase
      .from("interview_arena_sessions")
      .select("id, overall_score, total_duration_seconds, completed_at, started_at")
      .eq("student_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false }),
  ]);

  const completedArenas = arenaData ?? [];

  return (
    <div className="space-y-8">
      <InterviewsWorkspace initialInterviews={data ?? []} />

      {completedArenas.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Award className="h-4 w-4 text-[#C58A55]" />
              Interview Arena Assessments ({completedArenas.length})
            </CardTitle>
            <Link
              href="/student/interview-arena"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4"
            >
              Open Interview Arena
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            {completedArenas.map((arena) => (
              <div
                key={arena.id}
                className="flex items-center justify-between rounded-md border border-border/80 bg-background/60 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    5-Round AI Simulation
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(
                      arena.completed_at ?? arena.started_at
                    ).toLocaleDateString()}{" "}
                    · {Math.max(1, Math.round(arena.total_duration_seconds / 60))} min
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#202923] text-[#F5F2EA]">
                    {arena.overall_score ?? 0}/100
                  </Badge>
                  <Link
                    href={`/student/interview-arena?session=${arena.id}`}
                    className="text-xs font-medium underline underline-offset-4"
                  >
                    Report
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
