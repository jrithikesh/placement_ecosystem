import { dsaAttemptSchema } from "@/lib/validators/dsa-attempt";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

function extractLeetCodeSlugFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(url);
  return match?.[1] ? match[1].toLowerCase() : null;
}

export async function GET() {
  return handleStudentList("dsa_attempts", {
    column: "solved_at",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "dsa_attempts", dsaAttemptSchema, {
    mapInsert: (parsed, studentId) => {
      const { ai_interview_notes, ...rest } = parsed;
      return {
        ...rest,
        ...(ai_interview_notes !== undefined
          ? { ai_interview_notes: ai_interview_notes as unknown as import("@/types/database").Json | null }
          : {}),
        student_id: studentId,
        source: "manual",
        problem_slug: extractLeetCodeSlugFromUrl(parsed.problem_url),
        metadata_source: "manual",
        metadata_confidence: "verified",
        verification_status: parsed.status === "Solved" ? "manual" : "attempted",
      };
    },
  });
}
