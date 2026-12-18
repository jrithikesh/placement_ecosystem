import {
  goalPatchSchema,
  validateGoalConsistency,
} from "@/lib/validators/goal";
import {
  handleStudentDelete,
  handleStudentUpdate,
} from "@/lib/api/student-crud";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentUpdate(request, id, "goals", goalPatchSchema, {
    validateMerged: (merged) =>
      validateGoalConsistency({
        target_value: merged.target_value,
        current_value: merged.current_value,
        status: merged.status,
      }),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "goals");
}
