import { fetchWithAccessRefresh } from "@/lib/auth/refresh-client";
import {
  auditDetailSchema,
  auditListSchema,
  auditRunSchema,
  seoErrorSchema,
  websiteListSchema,
  websiteSchema,
  type AuditDetail,
  type AuditRun,
  type Website,
} from "./schema";

export class SeoRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SeoRequestError";
  }
}

export async function request<T>(
  path: string,
  init: RequestInit,
  parse: (value: unknown) => T,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchWithAccessRefresh(path, {
      ...init,
      cache: "no-store",
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new SeoRequestError(
      0,
      "Couldn’t reach the audit service. Try again.",
    );
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = seoErrorSchema.safeParse(body);
    throw new SeoRequestError(
      response.status,
      parsed.success
        ? parsed.data.error.message
        : "The request could not be completed.",
    );
  }
  try {
    return parse(body);
  } catch {
    throw new SeoRequestError(
      502,
      "The audit service returned an unexpected response.",
    );
  }
}

export async function listWebsites(): Promise<Website[]> {
  return (
    await request("/api/websites", {}, (body) => websiteListSchema.parse(body))
  ).items;
}

export function addWebsite(url: string): Promise<Website> {
  return request(
    "/api/websites",
    { method: "POST", body: JSON.stringify({ url }) },
    (body) => websiteSchema.parse(body),
  );
}

export async function listAudits(websiteId: string): Promise<AuditRun[]> {
  return (
    await request(
      `/api/websites/${encodeURIComponent(websiteId)}/audits`,
      {},
      (body) => auditListSchema.parse(body),
    )
  ).items;
}

export function startAudit(websiteId: string): Promise<AuditRun> {
  return request(
    `/api/websites/${encodeURIComponent(websiteId)}/audits`,
    { method: "POST" },
    (body) => auditRunSchema.parse(body),
  );
}

export function getAudit(runId: string): Promise<AuditDetail> {
  return request(`/api/seo/audits/${encodeURIComponent(runId)}`, {}, (body) =>
    auditDetailSchema.parse(body),
  );
}
