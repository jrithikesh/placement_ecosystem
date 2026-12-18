import { studentSkillPatchSchema } from "@/lib/validators/student-skill";
import {
  handleStudentDelete,
  handleStudentUpdate,
} from "@/lib/api/student-crud";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentUpdate(
    request,
    id,
    "student_skills",
    studentSkillPatchSchema,
    {
      duplicateMessage: "You already have another skill with this name.",
    }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "student_skills");
}
