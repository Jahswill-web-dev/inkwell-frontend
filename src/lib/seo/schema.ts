import { z } from "zod";

export const websiteSchema = z.object({
  id: z.uuid(),
  origin: z.url(),
  hostname: z.string(),
  verification_status: z.string(),
  created_at: z.string(),
});

export const websiteListSchema = z.object({ items: z.array(websiteSchema) });

export const auditRunSchema = z.object({
  id: z.uuid(),
  website_id: z.uuid(),
  status: z.enum(["queued", "running", "completed", "failed"]),
  ai_prompt_version: z.string().nullish(),
  ai_status: z
    .enum([
      "pending",
      "reviewing",
      "completed",
      "failed",
      "credits_required",
      "disabled",
    ])
    .default("disabled"),
  max_pages: z.number().int(),
  pages_crawled: z.number().int(),
  coverage: z
    .object({
      known: z.number().int().nonnegative(),
      checked: z.number().int().nonnegative(),
      unchecked: z.number().int().nonnegative(),
    })
    .nullish(),
  started_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  failure_reason: z.string().nullable(),
  created_at: z.string(),
});

export const auditListSchema = z.object({ items: z.array(auditRunSchema) });

export const auditedPageSchema = z.object({
  id: z.uuid(),
  requested_url: z.string(),
  final_url: z.string().nullable(),
  status_code: z.number().int().nullable(),
  error: z.string().nullable(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  canonical: z.string().nullable(),
  robots_directive: z.string().nullable(),
  h1_count: z.number().int(),
  redirect_count: z.number().int(),
  discovered_from: z.string().nullable(),
});

export const findingSchema = z.object({
  id: z.uuid(),
  page_id: z.uuid().nullable(),
  rule_id: z.string(),
  severity: z.enum(["high", "medium", "low", "info"]),
  url: z.string(),
  message: z.string(),
  evidence: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
});

export const auditDetailSchema = z.object({
  checks: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        category: z.string(),
        status: z.enum(["review", "sampled", "unavailable"]),
        sampled: z.number().int(),
        reason: z.string(),
        observations: z.array(
          z.object({ url: z.string(), detail: z.string() }),
        ),
      }),
    )
    .optional(),
  run: auditRunSchema,
  pages: z.array(auditedPageSchema),
  findings: z.array(findingSchema),
});

export const seoErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export type Website = z.infer<typeof websiteSchema>;
export type AuditRun = z.infer<typeof auditRunSchema>;
export type AuditDetail = z.infer<typeof auditDetailSchema>;
export type Finding = z.infer<typeof findingSchema>;
