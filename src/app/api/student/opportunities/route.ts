import { apiError, apiSuccess, mapDatabaseError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { fetchAuthenticatedStudentDataset } from "@/lib/supabase/student-dataset";
import { buildCareerDnaReport } from "@/lib/career-dna";
import { evaluateJobMatch } from "@/lib/recruiter/matching";
import type { CandidatePrivacyProfile } from "@/lib/recruiter/types";
import type { CompanyRow, JobApplicationRow, JobRow } from "@/types/database";

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;

  try {
    const [jobsRes, companiesRes, appsRes, dataset] = await Promise.all([
      supabase
        .from("jobs")
        .select("*")
        .eq("status", "Published")
        .order("created_at", { ascending: false }),
      supabase
        .from("companies")
        .select("id, name, industry, website, description, verification_status")
        .eq("verification_status", "Verified"),
      supabase
        .from("job_applications")
        .select("*")
        .eq("student_id", user.id)
        .order("applied_at", { ascending: false }),
      fetchAuthenticatedStudentDataset(supabase, user),
    ]);

    if (jobsRes.error) {
      const mapped = mapDatabaseError(jobsRes.error);
      return apiError(mapped.message, mapped.status);
    }

    const jobs = (jobsRes.data ?? []) as JobRow[];
    const companies = (companiesRes.data ?? []) as Array<
      Pick<
        CompanyRow,
        "id" | "name" | "industry" | "website" | "description" | "verification_status"
      >
    >;
    const companyMap = new Map(companies.map((c) => [c.id, c]));
    const applications = (appsRes.data ?? []) as JobApplicationRow[];
    const appByJobId = new Map(applications.map((a) => [a.job_id, a]));

    const careerDna = buildCareerDnaReport({
      profile: dataset.profile,
      skills: dataset.skills,
      dsaAttempts: dataset.dsaAttempts,
      projects: dataset.projects,
      mockInterviews: dataset.mockInterviews,
      aptitudeTests: dataset.aptitudeTests,
      goals: dataset.goals,
      preferences: dataset.preferences,
    });

    const studentPreviewProfile: CandidatePrivacyProfile = {
      studentId: user.id,
      displayName: dataset.profile?.full_name ?? "Student",
      isAnonymized: false,
      department: dataset.profile?.department ?? null,
      graduationYear: dataset.profile?.graduation_year ?? null,
      cgpa:
        dataset.profile?.cgpa !== null && dataset.profile?.cgpa !== undefined
          ? Number(dataset.profile.cgpa)
          : null,
      targetRole: dataset.profile?.target_role ?? null,
      githubUrl: dataset.profile?.github_url ?? null,
      linkedinUrl: dataset.profile?.linkedin_url ?? null,
      leetcodeUrl: dataset.profile?.leetcode_url ?? null,
      consent: {
        shareEducation: true,
        shareAptitudeSummary: true,
        shareInterviewSummary: true,
        shareProfileLinks: true,
      },
      skills: dataset.skills.map((s) => ({
        id: s.id,
        skill_name: s.skill_name,
        category: s.category,
        proficiency: s.proficiency,
        evidence_note: s.evidence_note,
      })),
      projects: dataset.projects.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        tech_stack: p.tech_stack ?? [],
        status: p.status,
        repo_url: p.repo_url,
        live_url: p.live_url,
        created_at: p.created_at,
      })),
      dsaAttempts: dataset.dsaAttempts.map((d) => ({
        id: d.id,
        title: d.title,
        platform: d.platform,
        topic: d.topic,
        difficulty: d.difficulty,
        status: d.status,
        solved_at: d.solved_at,
        created_at: d.created_at,
      })),
      aptitudeTests: dataset.aptitudeTests.map((a) => ({
        id: a.id,
        section: a.section,
        total_questions: a.total_questions,
        correct_answers: a.correct_answers,
        time_taken_minutes: a.time_taken_minutes,
        test_date: a.test_date,
      })),
      mockInterviews: dataset.mockInterviews.map((m) => ({
        id: m.id,
        interview_type: m.interview_type,
        problem_solving_score: m.problem_solving_score,
        code_quality_score: m.code_quality_score,
        communication_score: m.communication_score,
        confidence_score: m.confidence_score,
        interview_date: m.interview_date,
      })),
      preferredRoles: dataset.preferences?.preferred_roles ?? [],
      preferredTechnologies: dataset.preferences?.preferred_technologies ?? [],
    };

    const opportunities = jobs
      .filter((job) => companyMap.has(job.company_id))
      .map((job) => ({
        job,
        company: companyMap.get(job.company_id)!,
        application: appByJobId.get(job.id) ?? null,
        matchPreview: evaluateJobMatch(job, studentPreviewProfile, careerDna),
      }));

    return apiSuccess({ opportunities, applications });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load job opportunities.";
    return apiError(message, 500);
  }
}
