import { z } from "zod";
import { request } from "./client";

export const topics = {
  on_page: "Page copy",
  missing_answer: "Missing answer",
  internal_link: "Internal link",
  decline: "Declining clicks",
  overlap: "Content overlap",
  commercial_page: "New commercial page",
  image: "Image accessibility",
  structured_data: "Structured data",
};
const advice = z.object({
  topic: z.enum(
    Object.keys(topics) as [keyof typeof topics, ...(keyof typeof topics)[]],
  ),
  evidence_id: z.string(),
  priority: z.enum(["high", "medium", "low"]),
  title: z.string(),
  action: z.string(),
  reason: z.string(),
  verify: z.string(),
  source: z.string(),
  observation: z.string(),
  pages: z.array(z.httpUrl()),
});
const report = z.object({
  pages: z.number(),
  signals: z.number(),
  inspected: z.number(),
  model: z.string(),
  provider: z.string(),
  sources: z.array(z.string()),
  notes: z.array(z.string()),
  research: z
    .object({ keyword: z.string(), reason: z.string(), page: z.httpUrl() })
    .nullish(),
  recommendations: z.array(advice),
});
export const growthSchema = z.object({
  enabled: z.boolean(),
  connected: z.boolean(),
  research: z.boolean(),
  run: z
    .object({
      id: z.uuid(),
      created_at: z.string(),
      status: z.enum(["queued", "running", "completed", "failed"]),
      error: z.string().nullable(),
      report: report.nullable(),
    })
    .nullable(),
});
export const started = z.object({ id: z.uuid() });
export type Growth = z.infer<typeof growthSchema>;
export type GrowthReport = z.infer<typeof report>;
function path(id: string) {
  return "/api/websites/" + encodeURIComponent(id) + "/growth";
}
export function getGrowth(id: string) {
  return request(path(id), {}, (body) => growthSchema.parse(body));
}
export function startGrowth(
  id: string,
  options: {
    use_search_console: boolean;
    auto_research: boolean;
    location: number;
    language: string;
  },
) {
  return request(
    path(id),
    { method: "POST", body: JSON.stringify(options) },
    (body) => started.parse(body),
  );
}
