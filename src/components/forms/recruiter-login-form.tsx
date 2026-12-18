"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Building2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resolveSafeRecruiterRedirect } from "@/lib/supabase/redirects";
import { resolveUserRole } from "@/lib/supabase/roles";
import { loginSchema, type LoginInput } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/forms/field-error";

interface RecruiterLoginFormProps {
  nextPath?: string;
  initialError?: string;
}

export function RecruiterLoginForm({
  nextPath,
  initialError,
}: RecruiterLoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(
    initialError ?? null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("invalid login credentials")) {
        setServerError(
          "Incorrect email or password. Please verify your recruiter credentials."
        );
      } else if (lower.includes("email not confirmed")) {
        setServerError(
          "Your official email is not confirmed yet. Check your inbox before signing in."
        );
      } else {
        setServerError(error.message);
      }
      return;
    }

    if (data.user) {
      const role = await resolveUserRole(supabase, data.user);
      if (role !== "recruiter") {
        setServerError(
          "This account is registered as a Student account. Redirecting to the Student Portal..."
        );
        router.replace("/student/dashboard");
        router.refresh();
        return;
      }
    }

    router.replace(resolveSafeRecruiterRedirect(nextPath));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="recruiter-login-email">Official Work Email</Label>
        <Input
          id="recruiter-login-email"
          type="email"
          autoComplete="email"
          placeholder="talent@company.com"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="recruiter-login-password">Password</Label>
        <Input
          id="recruiter-login-password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
        <FieldError message={errors.password?.message} />
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full justify-center gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            <Building2 className="h-4 w-4 text-[#C58A55]" />
            Sign in to Recruiter Portal
          </>
        )}
      </Button>
    </form>
  );
}
