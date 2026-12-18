import { goalSchema } from "@/lib/validators/goal";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("goals", {
    column: "deadline",
    ascending: true,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "goals", goalSchema);
}
