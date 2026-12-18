"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import type { StudentConsentInput } from "@/lib/validators/recruiter";
import type { StudentRecruiterConsentRow } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ConsentSettingsCardProps {
  initialConsent: StudentRecruiterConsentRow;
}

const CONSENT_TOGGLES: Array<{
  key: keyof StudentConsentInput;
  label: string;
  description: string;
}> = [
  {
    key: "is_discoverable",
    label: "Allow Verified Recruiter Discovery",
    description:
      "Let verified employers discover your consented profile in Candidate Search (applying to a specific job always shares your application summary with that company).",
  },
  {
    key: "share_display_name",
    label: "Share Full Name (Uncheck to Appear Anonymized)",
    description:
      "When unchecked, recruiters see an anonymized Candidate ID until you reveal your identity.",
  },
  {
    key: "share_education",
    label: "Share Academic Department, Graduation Year & CGPA",
    description:
      "Allows employers to evaluate academic eligibility criteria automatically.",
  },
  {
    key: "share_aptitude_summary",
    label: "Share Aptitude Performance Summary",
    description:
      "Shares overall timed aptitude accuracy scores without exposing raw test dates or details.",
  },
  {
    key: "share_interview_summary",
    label: "Share Mock Interview Readiness Summary",
    description:
      "Shares numeric rubric averages (never shares interviewer names or qualitative feedback notes).",
  },
  {
    key: "share_profile_links",
    label: "Share GitHub, LinkedIn, LeetCode & Project URLs",
    description:
      "Allows verified recruiters to visit external portfolio and repository links.",
  },
];

export function ConsentSettingsCard({
  initialConsent,
}: ConsentSettingsCardProps) {
  const [form, setForm] = useState<StudentConsentInput>({
    is_discoverable: initialConsent.is_discoverable,
    share_display_name: initialConsent.share_display_name,
    share_education: initialConsent.share_education,
    share_aptitude_summary: initialConsent.share_aptitude_summary,
    share_interview_summary: initialConsent.share_interview_summary,
    share_profile_links: initialConsent.share_profile_links,
  });
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await apiFetch<StudentRecruiterConsentRow>(
        "/api/student/consent",
        {
          method: "PUT",
          body: JSON.stringify(form),
        }
      );
      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to update privacy consent settings.");
        return;
      }
      toast.success("Recruiter visibility & privacy preferences saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck className="h-4 w-4 text-[#556159]" />
          Recruiter Discovery &amp; Privacy Consent
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Control exactly which preparation summaries verified employers may
          view. Personal email addresses, DSA notes, personal goals, and
          Placement Risk &amp; Recovery reports are{" "}
          <strong>never shared</strong> with recruiters.
        </p>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="space-y-3">
          {CONSENT_TOGGLES.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-border/80 bg-background/60 p-3.5 hover:bg-secondary/20"
            >
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    [item.key]: e.target.checked,
                  }))
                }
                className="mt-1 h-4 w-4 rounded border-border accent-[#202923]"
              />
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-foreground">
                  {item.label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {item.description}
                </span>
              </div>
            </label>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving Consent...
              </>
            ) : (
              "Save Visibility Preferences"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
