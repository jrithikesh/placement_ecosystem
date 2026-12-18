import { mockInterviewSchema } from "@/lib/validators/mock-interview";
import {
  handleStudentCreate,
  handleStudentList,
} from "@/lib/api/student-crud";

export async function GET() {
  return handleStudentList("mock_interviews", {
    column: "interview_date",
    ascending: false,
  });
}

export async function POST(request: Request) {
  return handleStudentCreate(
    request,
    "mock_interviews",
    mockInterviewSchema
  );
}
