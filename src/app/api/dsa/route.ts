import { dsaAttemptSchema } from "@/lib/validators/dsa-attempt";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("dsa_attempts", {
    column: "solved_at",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "dsa_attempts", dsaAttemptSchema);
}
