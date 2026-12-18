import {
  aptitudeTestPatchSchema,
  validateAptitudeConsistency,
} from "@/lib/validators/aptitude-test";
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
    "aptitude_tests",
    aptitudeTestPatchSchema,
    {
      validateMerged: (merged) =>
        validateAptitudeConsistency({
          total_questions: merged.total_questions,
          correct_answers: merged.correct_answers,
        }),
    }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "aptitude_tests");
}
