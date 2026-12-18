"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { AlertCircle, Building2, CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ensureRecruiterOnboarding } from "@/lib/supabase/roles";
import {
  recruiterRegisterSchema,
  type RecruiterRegisterInput,
} from "@/lib/validators/recruiter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/forms/field-error";

export function RecruiterRegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<
    z.input<typeof recruiterRegisterSchema>,
    unknown,
    RecruiterRegisterInput
  >({
    resolver: zodResolver(recruiterRegisterSchema),
    defaultValues: {
      recruiter_name: "",
      designation: "",
      official_email: "",
      password: "",
      confirm_password: "",
      company_name: "",
      industry: "",
      company_website: "",
      company_description: "",
    },
  });

  async function onSubmit(values: RecruiterRegisterInput) {
    setServerError(null);
    const supabase = createClient();
    const normalizedEmail = values.official_email.trim();
    const emailRedirectTo = `${window.location.origin}/auth/callback?next=/recruiter/dashboard`;

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: values.password,
      options: {
        emailRedirectTo,
        data: {
          role: "recruiter",
          recruiter_name: values.recruiter_name.trim(),
          designation: values.designation.trim(),
          company_name: values.company_name.trim(),
          industry: values.industry.trim(),
          company_website: values.company_website || null,
          company_description: values.company_description || null,
        },
      },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (
        lower.includes("already registered") ||
        lower.includes("already exists") ||
        lower.includes("user already")
      ) {
        setServerError(
          "An account with this official email already exists. Please sign in instead."
        );
      } else {
        setServerError(error.message);
      }
      return;
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      setServerError(
        "An account with this official email already exists. Please sign in instead."
      );
      return;
    }

    if (!data.user) {
      setServerError("Registration could not be completed. Please try again.");
      return;
    }

    if (data.session) {
      try {
        await ensureRecruiterOnboarding(supabase, data.user, {
          recruiter_name: values.recruiter_name.trim(),
          designation: values.designation.trim(),
          official_email: normalizedEmail,
          company_name: values.company_name.trim(),
          industry: values.industry.trim(),
          company_website: values.company_website ?? null,
          company_description: values.company_description ?? null,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Recruiter account created, but onboarding setup failed.";
        setServerError(message);
        return;
      }

      router.replace("/recruiter/dashboard");
      router.refresh();
      return;
    }

    setConfirmationEmail(normalizedEmail);
  }

  if (confirmationEmail) {
    return (
      <div className="space-y-4 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#202923]" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-foreground">
              Verify your official email
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A confirmation link has been sent to{" "}
              <span className="font-mono text-xs font-medium text-foreground">
                {confirmationEmail}
              </span>
              . Confirm your email to initialize your company onboarding profile.
              Note that company verification starts in{" "}
              <span className="font-medium text-foreground">Pending</span> status
              until reviewed.
            </p>
          </div>
        </div>
        <div>
          <Link
            href="/recruiter/login"
            className="text-sm font-medium text-foreground underline underline-offset-4"
          >
            Return to Recruiter Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="recruiter_name">Recruiter Name</Label>
          <Input
            id="recruiter_name"
            placeholder="Meera Nair"
            aria-invalid={Boolean(errors.recruiter_name)}
            {...register("recruiter_name")}
          />
          <FieldError message={errors.recruiter_name?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="designation">Designation</Label>
          <Input
            id="designation"
            placeholder="University Recruiting Lead"
            aria-invalid={Boolean(errors.designation)}
            {...register("designation")}
          />
          <FieldError message={errors.designation?.message} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="official_email">Official Work Email</Label>
        <Input
          id="official_email"
          type="email"
          placeholder="talent@company.com"
          aria-invalid={Boolean(errors.official_email)}
          {...register("official_email")}
        />
        <FieldError message={errors.official_email?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="recruiter_password">Password</Label>
          <Input
            id="recruiter_password"
            type="password"
            placeholder="Minimum 8 characters"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <FieldError message={errors.password?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="recruiter_confirm_password">Confirm Password</Label>
          <Input
            id="recruiter_confirm_password"
            type="password"
            placeholder="Repeat password"
            aria-invalid={Boolean(errors.confirm_password)}
            {...register("confirm_password")}
          />
          <FieldError message={errors.confirm_password?.message} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="company_name">Company Name</Label>
          <Input
            id="company_name"
            placeholder="Veridian Systems"
            aria-invalid={Boolean(errors.company_name)}
            {...register("company_name")}
          />
          <FieldError message={errors.company_name?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="industry">Industry</Label>
          <Input
            id="industry"
            placeholder="Enterprise Software"
            aria-invalid={Boolean(errors.industry)}
            {...register("industry")}
          />
          <FieldError message={errors.industry?.message} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company_website">Company Website (optional)</Label>
        <Input
          id="company_website"
          type="url"
          placeholder="https://company.com"
          aria-invalid={Boolean(errors.company_website)}
          {...register("company_website")}
        />
        <FieldError message={errors.company_website?.message} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company_description">
          Company Description (optional)
        </Label>
        <Textarea
          id="company_description"
          rows={3}
          placeholder="Briefly describe your engineering teams and campus hiring focus."
          aria-invalid={Boolean(errors.company_description)}
          {...register("company_description")}
        />
        <FieldError message={errors.company_description?.message} />
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full justify-center gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting onboarding...
          </>
        ) : (
          <>
            <Building2 className="h-4 w-4 text-[#C58A55]" />
            Register Recruiter &amp; Company
          </>
        )}
      </Button>
    </form>
  );
}
