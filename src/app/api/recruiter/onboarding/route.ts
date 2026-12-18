import {
  apiError,
  apiSuccess,
  formatZodError,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { ensureRecruiterOnboarding } from "@/lib/supabase/roles";
import { recruiterOnboardingSchema } from "@/lib/validators/recruiter";

export async function GET() {
  const auth = await getRecruiterApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  return apiSuccess({
    recruiterProfile: auth.context.recruiterProfile,
    company: auth.context.company,
  });
}

export async function POST(request: Request) {
  const auth = await getRecruiterApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = recruiterOnboardingSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const input = validation.data;
  const { supabase, user, recruiterProfile, company } = auth.context;

  try {
    if (recruiterProfile && company) {
      const { data: updatedCompany, error: companyErr } = await supabase
        .from("companies")
        .update({
          name: input.company_name,
          industry: input.industry,
          website: input.company_website,
          description: input.company_description,
        })
        .eq("id", company.id)
        .select("*")
        .single();

      if (companyErr) {
        const mapped = mapDatabaseError(companyErr);
        return apiError(mapped.message, mapped.status);
      }

      const { data: updatedRecruiter, error: recruiterErr } = await supabase
        .from("recruiter_profiles")
        .update({
          recruiter_name: input.recruiter_name,
          designation: input.designation,
          official_email: input.official_email,
        })
        .eq("id", user.id)
        .select("*")
        .single();

      if (recruiterErr) {
        const mapped = mapDatabaseError(recruiterErr);
        return apiError(mapped.message, mapped.status);
      }

      return apiSuccess({
        recruiterProfile: updatedRecruiter,
        company: updatedCompany,
      });
    }

    const created = await ensureRecruiterOnboarding(supabase, user, {
      recruiter_name: input.recruiter_name,
      designation: input.designation,
      official_email: input.official_email,
      company_name: input.company_name,
      industry: input.industry,
      company_website: input.company_website,
      company_description: input.company_description,
    });

    return apiSuccess(created, 201);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save recruiter onboarding.";
    return apiError(message, 500);
  }
}
