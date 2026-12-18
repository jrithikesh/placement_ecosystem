import { ensureStudentProfile } from "@/lib/supabase/profile";
import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { ProfileWorkspace } from "@/components/student/profile-workspace";
import { ConsentSettingsCard } from "@/components/student/consent-settings-card";

export const instant = false;

export default async function StudentProfilePage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const [profile, skillsResult, consentResult] = await Promise.all([
    ensureStudentProfile(supabase, user),
    supabase
      .from("student_skills")
      .select("*")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("student_recruiter_consent")
      .select("*")
      .eq("student_id", user.id)
      .maybeSingle(),
  ]);

  const safeProfile = profile ?? {
    id: user.id,
    full_name: user.email?.split("@")[0] ?? "Student",
    email: user.email ?? "",
    department: null,
    graduation_year: null,
    cgpa: null,
    target_role: null,
    target_companies: null,
    github_url: null,
    linkedin_url: null,
    leetcode_url: null,
    resume_url: null,
    updated_at: new Date().toISOString(),
  };

  const safeConsent = consentResult.data ?? {
    student_id: user.id,
    is_discoverable: false,
    share_display_name: true,
    share_education: true,
    share_aptitude_summary: true,
    share_interview_summary: true,
    share_profile_links: false,
    updated_at: new Date().toISOString(),
  };

  return (
    <div className="space-y-8">
      <ProfileWorkspace
        initialProfile={safeProfile}
        initialSkills={skillsResult.data ?? []}
      />
      <ConsentSettingsCard initialConsent={safeConsent} />
    </div>
  );
}
