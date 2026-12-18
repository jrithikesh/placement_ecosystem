import { projectSchema } from "@/lib/validators/project";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("projects", {
    column: "created_at",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "projects", projectSchema);
}
