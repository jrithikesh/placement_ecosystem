import type { z } from "zod";
import type { Database } from "@/types/database";
import {
  apiError,
  apiSuccess,
  formatZodError,
  getAuthenticatedApiContext,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "./response";

export type StudentOwnedTable =
  | "student_skills"
  | "dsa_attempts"
  | "projects"
  | "mock_interviews"
  | "aptitude_tests"
  | "goals";

type TableRow<T extends StudentOwnedTable> =
  Database["public"]["Tables"][T]["Row"];
type TableInsert<T extends StudentOwnedTable> =
  Database["public"]["Tables"][T]["Insert"];
type TableUpdate<T extends StudentOwnedTable> =
  Database["public"]["Tables"][T]["Update"];

interface OrderOptions {
  column: string;
  ascending?: boolean;
}

/**
 * PostgREST generic table type inference cannot resolve a generic union `T extends StudentOwnedTable`.
 * Scoping the cast to this helper keeps all exported CRUD handlers strictly typed per table.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromOwnedTable(supabase: any, table: StudentOwnedTable): any {
  return supabase.from(table);
}

export async function handleStudentList<T extends StudentOwnedTable>(
  table: T,
  orderBy: OrderOptions
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const { data, error } = await fromOwnedTable(auth.supabase, table)
    .select("*")
    .eq("student_id", auth.user.id)
    .order(orderBy.column, { ascending: orderBy.ascending ?? false });

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess((data ?? []) as TableRow<T>[]);
}

export async function handleStudentCreate<
  T extends StudentOwnedTable,
  TSchema extends z.ZodTypeAny,
>(
  request: Request,
  table: T,
  schema: TSchema,
  options?: {
    duplicateMessage?: string;
    mapInsert?: (
      parsed: z.infer<TSchema>,
      studentId: string
    ) => TableInsert<T>;
  }
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = schema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const payload = options?.mapInsert
    ? options.mapInsert(validation.data, auth.user.id)
    : ({
        ...(validation.data as Record<string, unknown>),
        student_id: auth.user.id,
      } as TableInsert<T>);

  const { data, error } = await fromOwnedTable(auth.supabase, table)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error, options?.duplicateMessage);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data as TableRow<T>, 201);
}

export async function handleStudentUpdate<
  T extends StudentOwnedTable,
  TSchema extends z.ZodTypeAny,
>(
  request: Request,
  id: string,
  table: T,
  schema: TSchema,
  options?: {
    duplicateMessage?: string;
    validateMerged?: (
      merged: TableRow<T>,
      patch: z.infer<TSchema>
    ) => string | null;
  }
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  if (!isValidUuid(id)) {
    return apiError("Invalid record identifier", 400);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = schema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const rawPatch = { ...(validation.data as Record<string, unknown>) };
  delete rawPatch.id;
  delete rawPatch.student_id;

  if (Object.keys(rawPatch).length === 0) {
    return apiError("No valid fields provided for update", 400);
  }

  const { data: existing, error: fetchError } = await fromOwnedTable(
    auth.supabase,
    table
  )
    .select("*")
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .maybeSingle();

  if (fetchError) {
    const mapped = mapDatabaseError(fetchError);
    return apiError(mapped.message, mapped.status);
  }

  if (!existing) {
    return apiError("Record not found", 404);
  }

  if (options?.validateMerged) {
    const merged = {
      ...(existing as TableRow<T>),
      ...rawPatch,
    } as TableRow<T>;
    const consistencyError = options.validateMerged(merged, validation.data);
    if (consistencyError) {
      return apiError(consistencyError, 400);
    }
  }

  const { data, error } = await fromOwnedTable(auth.supabase, table)
    .update(rawPatch as TableUpdate<T>)
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error, options?.duplicateMessage);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data as TableRow<T>);
}

export async function handleStudentDelete<T extends StudentOwnedTable>(
  id: string,
  table: T
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  if (!isValidUuid(id)) {
    return apiError("Invalid record identifier", 400);
  }

  const { data, error } = await fromOwnedTable(auth.supabase, table)
    .delete()
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  if (!data) {
    return apiError("Record not found", 404);
  }

  return apiSuccess({ id: (data as { id: string }).id });
}
