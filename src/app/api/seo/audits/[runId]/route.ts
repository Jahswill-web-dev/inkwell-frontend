import { NextResponse } from "next/server";
import { z } from "zod";
import { auditDetailSchema } from "@/lib/seo/schema";
import { forwardSeo } from "@/lib/seo/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  if (!z.uuid().safeParse(runId).success) {
    return NextResponse.json(
      { error: { code: "invalid_id", message: "Invalid audit." } },
      { status: 400 },
    );
  }
  return forwardSeo(
    "GET",
    `/api/v1/seo/audits/${encodeURIComponent(runId)}`,
    auditDetailSchema,
  );
}
