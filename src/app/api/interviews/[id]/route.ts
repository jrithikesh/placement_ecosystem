import { mockInterviewPatchSchema } from "@/lib/validators/mock-interview";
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
    "mock_interviews",
    mockInterviewPatchSchema
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "mock_interviews");
}
