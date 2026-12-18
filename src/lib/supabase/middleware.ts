import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { resolveUserRole } from "./roles";

const STUDENT_AUTH_ROUTES = new Set(["/login", "/register"]);
const RECRUITER_AUTH_ROUTES = new Set([
  "/recruiter/login",
  "/recruiter/register",
]);

function copyResponseCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // Always validate/refresh the session with Supabase Auth on the server.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isStudentRoute = pathname.startsWith("/student");
  const isRecruiterAuthRoute = RECRUITER_AUTH_ROUTES.has(pathname);
  const isProtectedRecruiterRoute =
    pathname.startsWith("/recruiter") && !isRecruiterAuthRoute;

  if (!user) {
    if (isStudentRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("next", pathname);
      const redirectResponse = NextResponse.redirect(loginUrl);
      copyResponseCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    if (isProtectedRecruiterRoute) {
      const recruiterLoginUrl = request.nextUrl.clone();
      recruiterLoginUrl.pathname = "/recruiter/login";
      recruiterLoginUrl.search = "";
      recruiterLoginUrl.searchParams.set("next", pathname);
      const redirectResponse = NextResponse.redirect(recruiterLoginUrl);
      copyResponseCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    return supabaseResponse;
  }

  if (
    STUDENT_AUTH_ROUTES.has(pathname) ||
    isRecruiterAuthRoute ||
    isStudentRoute ||
    isProtectedRecruiterRoute
  ) {
    const role = await resolveUserRole(supabase, user);

    if (role === "recruiter") {
      if (
        STUDENT_AUTH_ROUTES.has(pathname) ||
        isRecruiterAuthRoute ||
        isStudentRoute
      ) {
        const recruiterDashboardUrl = request.nextUrl.clone();
        recruiterDashboardUrl.pathname = "/recruiter/dashboard";
        recruiterDashboardUrl.search = "";
        const redirectResponse = NextResponse.redirect(recruiterDashboardUrl);
        copyResponseCookies(supabaseResponse, redirectResponse);
        return redirectResponse;
      }
    } else {
      if (
        STUDENT_AUTH_ROUTES.has(pathname) ||
        isRecruiterAuthRoute ||
        isProtectedRecruiterRoute
      ) {
        const studentDashboardUrl = request.nextUrl.clone();
        studentDashboardUrl.pathname = "/student/dashboard";
        studentDashboardUrl.search = "";
        const redirectResponse = NextResponse.redirect(studentDashboardUrl);
        copyResponseCookies(supabaseResponse, redirectResponse);
        return redirectResponse;
      }
    }
  }

  return supabaseResponse;
}
