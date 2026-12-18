import { projectPatchSchema } from "@/lib/validators/project";
import {
  handleStudentDelete,
  handleStudentUpdate,
} from "@/lib/api/student-crud";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentUpdate(request, id, "projects", projectPatchSchema);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "projects");
}
