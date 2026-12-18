"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Building2, CheckCircle2, Clock, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import {
  recruiterOnboardingSchema,
  type RecruiterOnboardingInput,
} from "@/lib/validators/recruiter";
import type { CompanyRow, RecruiterProfileRow } from "@/types/database";
import { ModuleHeader } from "@/components/layout/module-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/forms/field-error";

interface OnboardingWorkspaceProps {
  initialEmail: string;
  initialRecruiterProfile: RecruiterProfileRow | null;
  initialCompany: CompanyRow | null;
}

export function OnboardingWorkspace({
  initialEmail,
  initialRecruiterProfile,
  initialCompany,
}: OnboardingWorkspaceProps) {
  const router = useRouter();
  const [company, setCompany] = useState<CompanyRow | null>(initialCompany);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<
    z.input<typeof recruiterOnboardingSchema>,
    unknown,
    RecruiterOnboardingInput
  >({
    resolver: zodResolver(recruiterOnboardingSchema),
    defaultValues: {
      recruiter_name: initialRecruiterProfile?.recruiter_name ?? "",
      designation: initialRecruiterProfile?.designation ?? "",
      official_email:
        initialRecruiterProfile?.official_email ?? initialEmail,
      company_name: initialCompany?.name ?? "",
      industry: initialCompany?.industry ?? "",
      company_website: initialCompany?.website ?? "",
      company_description: initialCompany?.description ?? "",
    },
  });

  async function onSubmit(values: RecruiterOnboardingInput) {
    setSaving(true);
    try {
      const res = await apiFetch<{
        recruiterProfile: RecruiterProfileRow;
        company: CompanyRow;
      }>("/api/recruiter/onboarding", {
        method: "POST",
        body: JSON.stringify(values),
      });

      if (res.error || !res.data) {
        toast.error(res.error ?? "Failed to update company onboarding.");
        return;
      }

      setCompany(res.data.company);
      toast.success("Recruiter and company profile saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const verificationStatus = company?.verification_status ?? "Pending";

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Employer Identity"
        title="Company Profile & Verification"
        description="Maintain your verified employer credentials, industry focus, and authorized hiring identity."
      />

      <Card className="border-border bg-card">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            {verificationStatus === "Verified" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#202923]" />
            ) : verificationStatus === "Rejected" ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
            ) : (
              <Clock className="mt-0.5 h-5 w-5 text-[#C58A55]" />
            )}
            <div>
              <p className="text-sm font-semibold text-foreground">
                Company Verification Status: {verificationStatus}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {verificationStatus === "Verified"
                  ? "Your company is verified. You can publish campus opportunities and browse consent-approved student evidence."
                  : "Verification prevents unauthorized access to student discovery. Draft job openings can still be prepared while Pending."}
              </p>
            </div>
          </div>
          <span className="rounded-sm border border-border bg-secondary px-2.5 py-1 font-mono text-xs text-foreground">
            {verificationStatus.toUpperCase()}
          </span>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Building2 className="h-4 w-4 text-[#C58A55]" />
            Employer &amp; Recruiter Details
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-recruiter-name">Recruiter Name</Label>
                <Input id="onb-recruiter-name" {...register("recruiter_name")} />
                <FieldError message={errors.recruiter_name?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="onb-designation">Designation</Label>
                <Input id="onb-designation" {...register("designation")} />
                <FieldError message={errors.designation?.message} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onb-official-email">Official Email</Label>
              <Input
                id="onb-official-email"
                type="email"
                {...register("official_email")}
              />
              <FieldError message={errors.official_email?.message} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-company-name">Company Name</Label>
                <Input id="onb-company-name" {...register("company_name")} />
                <FieldError message={errors.company_name?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="onb-industry">Industry</Label>
                <Input id="onb-industry" {...register("industry")} />
                <FieldError message={errors.industry?.message} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onb-website">Company Website</Label>
              <Input
                id="onb-website"
                type="url"
                placeholder="https://company.com"
                {...register("company_website")}
              />
              <FieldError message={errors.company_website?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onb-desc">Company Description</Label>
              <Textarea
                id="onb-desc"
                rows={4}
                placeholder="Describe engineering culture, products, and campus role tracks."
                {...register("company_description")}
              />
              <FieldError message={errors.company_description?.message} />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Company Profile"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
