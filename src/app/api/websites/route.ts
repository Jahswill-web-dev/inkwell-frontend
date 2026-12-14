import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { websiteListSchema, websiteSchema } from "@/lib/seo/schema";
import { forwardSeo } from "@/lib/seo/server";

export async function GET() {
  return forwardSeo("GET", "/api/v1/websites", websiteListSchema);
}

export async function POST(request: NextRequest) {
  const parsed = z
    .object({ url: z.string().trim().min(1).max(2048) })
    .safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: { code: "invalid_website_url", message: "Enter a website URL." },
      },
      { status: 422 },
    );
  }
  return forwardSeo("POST", "/api/v1/websites", websiteSchema, parsed.data);
}
