"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ensureStudentProfile } from "@/lib/supabase/profile";
import { registerSchema, type RegisterInput } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/forms/field-error";

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
      department: "",
      graduation_year: 2027,
      cgpa: 8.0,
    },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    const supabase = createClient();
    const normalizedEmail = values.email.trim();
    const emailRedirectTo = `${window.location.origin}/auth/callback`;

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: values.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: values.full_name.trim(),
          department: values.department.trim(),
          graduation_year: values.graduation_year,
          cgpa: Number(values.cgpa.toFixed(2)),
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
          "An account with this email already exists. Please sign in instead."
        );
      } else {
        setServerError(error.message);
      }
      return;
    }

    // Supabase returns an empty identities array on duplicate emails when email confirmation is enabled.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      setServerError(
        "An account with this email already exists. Please sign in instead."
      );
      return;
    }

    if (!data.user) {
      setServerError("Registration could not be completed. Please try again.");
      return;
    }

    if (data.session) {
      try {
        await ensureStudentProfile(supabase, data.user, {
          full_name: values.full_name.trim(),
          department: values.department.trim(),
          graduation_year: values.graduation_year,
          cgpa: Number(values.cgpa.toFixed(2)),
        });
      } catch (profileError) {
        const message =
          profileError instanceof Error
            ? profileError.message
            : "Account created, but failed to create the student profile.";
        setServerError(message);
        return;
      }

      router.replace("/student/dashboard");
      router.refresh();
      return;
    }

    // Email confirmation is enabled: do not claim the student is authenticated yet.
    setConfirmationEmail(normalizedEmail);
  }

  if (confirmationEmail) {
    return (
      <div className="space-y-4 rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#202923]" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-foreground">
              Confirm your email to finish setup
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A confirmation link has been sent to{" "}
              <span className="font-mono text-xs font-medium text-foreground">
                {confirmationEmail}
              </span>
              . Open that link to verify your account and automatically
              initialize your student profile.
            </p>
          </div>
        </div>
        <div className="pt-1">
          <Link
            href="/login"
            className="inline-flex items-center text-sm font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Return to sign in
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
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="reg-full-name">Full Name</Label>
          <Input
            id="reg-full-name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Mehta"
            aria-invalid={Boolean(errors.full_name)}
            {...register("full_name")}
          />
          <FieldError message={errors.full_name?.message} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="reg-email">Email Address</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="student@university.edu"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          <FieldError message={errors.email?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Password</Label>
          <Input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <FieldError message={errors.password?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-confirm-password">Confirm Password</Label>
          <Input
            id="reg-confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            aria-invalid={Boolean(errors.confirm_password)}
            {...register("confirm_password")}
          />
          <FieldError message={errors.confirm_password?.message} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="reg-department">Department</Label>
          <Input
            id="reg-department"
            type="text"
            placeholder="Computer Science & Engineering"
            aria-invalid={Boolean(errors.department)}
            {...register("department")}
          />
          <FieldError message={errors.department?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-grad-year">Graduation Year</Label>
          <Input
            id="reg-grad-year"
            type="number"
            min={2000}
            max={2040}
            step={1}
            aria-invalid={Boolean(errors.graduation_year)}
            {...register("graduation_year", { valueAsNumber: true })}
          />
          <FieldError message={errors.graduation_year?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-cgpa">CGPA (0 – 10)</Label>
          <Input
            id="reg-cgpa"
            type="number"
            min={0}
            max={10}
            step="0.01"
            aria-invalid={Boolean(errors.cgpa)}
            {...register("cgpa", { valueAsNumber: true })}
          />
          <FieldError message={errors.cgpa?.message} />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 w-full justify-center gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating account...
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" />
            Create Student Account
          </>
        )}
      </Button>
    </form>
  );
}
