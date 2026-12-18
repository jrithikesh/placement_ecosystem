import {
  apiError,
  apiSuccess,
  formatZodError,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { jobCreateSchema } from "@/lib/validators/recruiter";

export async function GET() {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data ?? []);
}

export async function POST(request: Request) {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = jobCreateSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const input = validation.data;
  if (input.status === "Published" && company.verification_status !== "Verified") {
    return apiError(
      "Your company must be verified before publishing live opportunities. Save as Draft until verification completes.",
      403
    );
  }

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      company_id: company.id,
      recruiter_id: user.id,
      title: input.title,
      description: input.description,
      employment_type: input.employment_type,
      required_skills: input.required_skills,
      preferred_skills: input.preferred_skills,
      eligibility_criteria: input.eligibility_criteria,
      min_cgpa: input.min_cgpa,
      min_aptitude_score: input.min_aptitude_score,
      min_dsa_solved: input.min_dsa_solved,
      application_deadline: input.application_deadline,
      location: input.location,
      work_mode: input.work_mode,
      openings: input.openings,
      status: input.status,
    })
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data, 201);
}
