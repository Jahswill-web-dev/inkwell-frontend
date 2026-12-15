import { NextResponse } from "next/server";
import { z } from "zod";
import { forwardSeo } from "@/lib/seo/server";
import { searchSchemas } from "@/lib/seo/search";

export async function POST(
  request: Request,
  context: { params: Promise<{ websiteId: string }> },
) {
  const { websiteId } = await context.params;
  const data = await request.json().catch(() => null);
  if (
    !z.uuid().safeParse(websiteId).success ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    typeof data?.action !== "string" ||
    !Object.hasOwn(searchSchemas, data.action)
  ) {
    return NextResponse.json(
      { error: { code: "invalid_input", message: "Invalid search request." } },
      { status: 400 },
    );
  }
  return forwardSeo(
    "POST",
    "/api/v1/seo/websites/" + websiteId + "/search",
    searchSchemas[data.action as keyof typeof searchSchemas],
    data,
  );
}
