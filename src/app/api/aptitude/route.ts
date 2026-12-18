import { aptitudeTestSchema } from "@/lib/validators/aptitude-test";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("aptitude_tests", {
    column: "test_date",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(request, "aptitude_tests", aptitudeTestSchema);
}
