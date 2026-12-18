import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CompanyRow,
  Database,
  JobApplicationRow,
  JobApplicationStatus,
  JobRow,
  RecruiterNoteRow,
  RecruiterProfileRow,
} from "@/types/database";
import {
  buildCandidateDiscoverySummary,
  evaluateJobMatch,
  mapRpcRowToCandidatePrivacyProfile,
} from "./matching";
import type {
  ApplicationWithCandidateMatch,
  CandidateDiscoverySummary,
  RecruiterDashboardSummary,
} from "./types";

export async function fetchRecruiterDashboardSummary(
  supabase: SupabaseClient<Database>,
  company: CompanyRow,
  recruiterProfile: RecruiterProfileRow
): Promise<RecruiterDashboardSummary> {
  const { data: jobsData, error: jobsError } = await supabase
    .from("jobs")
    .select("*")
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });

  if (jobsError) {
    throw new Error(jobsError.message);
  }

  const jobs = (jobsData ?? []) as JobRow[];
  const jobIds = jobs.map((j) => j.id);
  const jobMap = new Map(jobs.map((j) => [j.id, j]));

  let applications: JobApplicationRow[] = [];
  if (jobIds.length > 0) {
    const { data: appsData, error: appsError } = await supabase
      .from("job_applications")
      .select("*")
      .in("job_id", jobIds)
      .order("applied_at", { ascending: false });

    if (appsError) {
      throw new Error(appsError.message);
    }
    applications = (appsData ?? []) as JobApplicationRow[];
  }

  const appIds = applications.map((a) => a.id);
  let notes: RecruiterNoteRow[] = [];
  if (appIds.length > 0) {
    const { data: notesData, error: notesError } = await supabase
      .from("recruiter_notes")
      .select("*")
      .in("application_id", appIds)
      .order("created_at", { ascending: false })
      .limit(10);

    if (!notesError && notesData) {
      notes = notesData as RecruiterNoteRow[];
    }
  }

  const activeJobs = jobs.filter((j) => j.status === "Published").length;
  const draftJobs = jobs.filter((j) => j.status === "Draft").length;
  const closedJobs = jobs.filter((j) => j.status === "Closed").length;

  const statusOrder: JobApplicationStatus[] = [
    "Applied",
    "Under Review",
    "Shortlisted",
    "Rejected",
  ];
  const countsByStatus = new Map<JobApplicationStatus, number>(
    statusOrder.map((s) => [s, 0])
  );
  const countsByJob = new Map<string, { total: number; shortlisted: number }>();

  for (const app of applications) {
    countsByStatus.set(app.status, (countsByStatus.get(app.status) ?? 0) + 1);
    const prev = countsByJob.get(app.job_id) ?? { total: 0, shortlisted: 0 };
    prev.total += 1;
    if (app.status === "Shortlisted") {
      prev.shortlisted += 1;
    }
    countsByJob.set(app.job_id, prev);
  }

  const shortlistedCandidates = countsByStatus.get("Shortlisted") ?? 0;
  const awaitingReview =
    (countsByStatus.get("Applied") ?? 0) +
    (countsByStatus.get("Under Review") ?? 0);

  const recentActivity: RecruiterDashboardSummary["recentActivity"] = [];

  for (const app of applications.slice(0, 6)) {
    const job = jobMap.get(app.job_id);
    recentActivity.push({
      id: `app-${app.id}`,
      type: "application",
      title: `Application received (${app.status})`,
      subtitle: job ? job.title : "Open role",
      timestamp: app.updated_at || app.applied_at,
      href: `/recruiter/jobs/${app.job_id}`,
    });
  }

  for (const job of jobs.slice(0, 5)) {
    recentActivity.push({
      id: `job-${job.id}`,
      type: "job",
      title: `${job.title} (${job.status})`,
      subtitle: `${job.employment_type} · ${job.location}`,
      timestamp: job.updated_at || job.created_at,
      href: `/recruiter/jobs/${job.id}`,
    });
  }

  for (const note of notes.slice(0, 4)) {
    const app = applications.find((a) => a.id === note.application_id);
    const job = app ? jobMap.get(app.job_id) : undefined;
    recentActivity.push({
      id: `note-${note.id}`,
      type: "note",
      title: "Recruiter review note added",
      subtitle: job ? job.title : "Candidate evaluation",
      timestamp: note.created_at,
      href: app ? `/recruiter/jobs/${app.job_id}` : "/recruiter/jobs",
    });
  }

  recentActivity.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return {
    company,
    recruiterProfile,
    kpis: {
      activeJobs,
      draftJobs,
      closedJobs,
      totalApplications: applications.length,
      shortlistedCandidates,
      awaitingReview,
    },
    pipeline: statusOrder.map((stage) => ({
      stage,
      count: countsByStatus.get(stage) ?? 0,
    })),
    recentActivity: recentActivity.slice(0, 10),
    jobs: jobs.map((job) => {
      const counts = countsByJob.get(job.id) ?? { total: 0, shortlisted: 0 };
      return {
        ...job,
        applicationCount: counts.total,
        shortlistedCount: counts.shortlisted,
      };
    }),
  };
}

export async function fetchConsentedCandidatesForRecruiter(
  supabase: SupabaseClient<Database>,
  options?: {
    targetJob?: JobRow | null;
    studentId?: string | null;
  }
): Promise<CandidateDiscoverySummary[]> {
  const { data, error } = await supabase.rpc(
    "get_consented_candidates_for_recruiter",
    {
      p_student_id: options?.studentId ?? null,
    }
  );

  if (error) {
    throw new Error(error.message);
  }

  const rows = data ?? [];
  return rows.map((row) => {
    const profile = mapRpcRowToCandidatePrivacyProfile(row);
    return buildCandidateDiscoverySummary(profile, options?.targetJob ?? null);
  });
}

export async function fetchJobWithMatchedApplicants(
  supabase: SupabaseClient<Database>,
  companyId: string,
  jobId: string
): Promise<{
  job: JobRow | null;
  applications: ApplicationWithCandidateMatch[];
}> {
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", jobId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (jobError) {
    throw new Error(jobError.message);
  }

  if (!job) {
    return { job: null, applications: [] };
  }

  const { data: appsData, error: appsError } = await supabase
    .from("job_applications")
    .select("*")
    .eq("job_id", job.id)
    .order("applied_at", { ascending: false });

  if (appsError) {
    throw new Error(appsError.message);
  }

  const apps = (appsData ?? []) as JobApplicationRow[];
  if (apps.length === 0) {
    return { job, applications: [] };
  }

  const appIds = apps.map((a) => a.id);
  const { data: notesData } = await supabase
    .from("recruiter_notes")
    .select("*")
    .in("application_id", appIds)
    .order("created_at", { ascending: false });

  const notesByApp = new Map<string, RecruiterNoteRow[]>();
  for (const n of (notesData ?? []) as RecruiterNoteRow[]) {
    const arr = notesByApp.get(n.application_id) ?? [];
    arr.push(n);
    notesByApp.set(n.application_id, arr);
  }

  const candidateSummaries = await fetchConsentedCandidatesForRecruiter(
    supabase,
    { targetJob: job }
  );
  const candidateMap = new Map(
    candidateSummaries.map((c) => [c.candidate.studentId, c])
  );

  const enriched: ApplicationWithCandidateMatch[] = [];
  for (const application of apps) {
    const summary = candidateMap.get(application.student_id);
    if (!summary) continue;
    const jobMatch =
      summary.jobMatch ??
      evaluateJobMatch(job, summary.candidate, summary.careerDna);
    enriched.push({
      application,
      candidate: summary,
      jobMatch,
      notes: notesByApp.get(application.id) ?? [],
    });
  }

  enriched.sort(
    (a, b) => (b.jobMatch.matchScore ?? -1) - (a.jobMatch.matchScore ?? -1)
  );

  return { job, applications: enriched };
}
