import { studentSkillSchema } from "@/lib/validators/student-skill";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("student_skills", {
    column: "created_at",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "student_skills", studentSkillSchema, {
    duplicateMessage: "You have already added a skill with this name.",
  });
}
