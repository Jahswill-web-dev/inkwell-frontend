import { NextResponse } from "next/server";
import { z } from "zod";
import { auditListSchema, auditRunSchema } from "@/lib/seo/schema";
import { forwardSeo } from "@/lib/seo/server";

type Context = { params: Promise<{ websiteId: string }> };

function path(id: string): string | null {
  return z.uuid().safeParse(id).success
    ? `/api/v1/seo/websites/${encodeURIComponent(id)}/audits`
    : null;
}

export async function GET(_request: Request, context: Context) {
  const target = path((await context.params).websiteId);
  if (!target)
    return NextResponse.json(
      { error: { code: "invalid_id", message: "Invalid website." } },
      { status: 400 },
    );
  return forwardSeo("GET", target, auditListSchema);
}

export async function POST(_request: Request, context: Context) {
  const target = path((await context.params).websiteId);
  if (!target)
    return NextResponse.json(
      { error: { code: "invalid_id", message: "Invalid website." } },
      { status: 400 },
    );
  return forwardSeo("POST", target, auditRunSchema);
}
