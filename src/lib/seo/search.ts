import { z } from "zod";
import { request } from "./client";

export const searchSchemas = {
  status: z.object({
    google: z.boolean(),
    connected: z.boolean(),
    disconnectable: z.boolean(),
    research: z.boolean(),
  }),
  authorize: z.object({
    url: z
      .url()
      .refine(
        (value) => new URL(value).origin === "https://accounts.google.com",
      ),
  }),
  connect: z.object({ ok: z.literal(true) }),
  disconnect: z.object({ ok: z.literal(true) }),
  performance: z.object({
    start: z.string(),
    end: z.string(),
    property: z.string(),
    rows: z.array(
      z.object({
        query: z.string(),
        page: z.httpUrl(),
        clicks: z.number(),
        impressions: z.number(),
        ctr: z.number(),
        position: z.number(),
      }),
    ),
  }),
  research: z.object({
    ideas: z
      .array(z.object({ keyword: z.string(), volume: z.number().nullable() }))
      .nullable(),
    organic: z
      .array(
        z.object({ rank: z.number(), title: z.string(), url: z.httpUrl() }),
      )
      .nullable(),
  }),
};
export type SearchData<K extends keyof typeof searchSchemas> = z.infer<
  (typeof searchSchemas)[K]
>;
export function searchTool<K extends keyof typeof searchSchemas>(
  id: string,
  action: K,
  params: Record<string, string | number> = {},
): Promise<SearchData<K>> {
  return request(
    "/api/websites/" + encodeURIComponent(id) + "/search",
    { method: "POST", body: JSON.stringify({ ...params, action }) },
    (data) => searchSchemas[action].parse(data) as SearchData<K>,
  );
}
