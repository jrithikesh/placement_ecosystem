import { NextResponse } from "next/server";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ data, error: null }, { status });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ data: null, error: message }, { status });
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function formatZodError(error: z.ZodError): string {
  const firstIssue = error.issues[0];
  return firstIssue?.message ?? "Invalid request payload";
}

export async function parseJsonBody(
  request: Request
): Promise<{ body: unknown; error: null } | { body: null; error: string }> {
  try {
    const body = await request.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return { body: null, error: "Request body must be a JSON object" };
    }
    return { body, error: null };
  } catch {
    return { body: null, error: "Invalid JSON request body" };
  }
}

export async function getAuthenticatedApiContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return { supabase, user };
}

export function mapDatabaseError(
  error: { code?: string; message: string },
  duplicateMessage = "A matching record already exists"
): { message: string; status: number } {
  if (error.code === "23505") {
    return { message: duplicateMessage, status: 409 };
  }
  if (error.code === "23514" || error.code === "22P02") {
    return { message: error.message, status: 400 };
  }
  if (error.code === "42501") {
    return { message: "Forbidden", status: 403 };
  }
  return { message: error.message, status: 500 };
}
