import { z } from "zod";

/**
 * Accepts a valid HTTP/HTTPS URL or an empty string (normalized to null)
 * so optional form fields submit cleanly.
 */
export const optionalHttpUrlSchema = z
  .union([
    z
      .string()
      .trim()
      .url("Enter a valid URL")
      .refine(
        (value) => value.startsWith("http://") || value.startsWith("https://"),
        "URL must start with http:// or https://"
      ),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((value) => (value === "" || value === undefined ? null : value));

export const optionalTrimmedTextSchema = (maxLength: number) =>
  z
    .union([z.string().trim().max(maxLength), z.null()])
    .optional()
    .transform((value) => {
      if (value === undefined || value === null || value === "") {
        return null;
      }
      return value;
    });

export const isoDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const optionalIsoDateSchema = z
  .union([isoDateStringSchema, z.literal(""), z.null()])
  .optional()
  .transform((value) => (value === "" || value === undefined ? null : value));
