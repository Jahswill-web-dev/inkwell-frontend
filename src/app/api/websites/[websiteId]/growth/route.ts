import { NextResponse } from "next/server";
import { z } from "zod";
import { growthSchema, started } from "@/lib/seo/growth";
import { forwardSeo } from "@/lib/seo/server";

type Context = { params: Promise<{ websiteId: string }> };
async function handle(request: Request, context: Context) {
  const { websiteId } = await context.params;
  const invalid = () =>
    NextResponse.json(
      {
        error: {
          code: "invalid_input",
          message: "Invalid growth analysis request.",
        },
      },
      { status: 400 },
    );
  if (!z.uuid().safeParse(websiteId).success) return invalid();
  const url = "/api/v1/seo/websites/" + websiteId + "/growth";
  if (request.method === "GET") return forwardSeo("GET", url, growthSchema);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return invalid();
  const data = await request.json().catch(() => null);
  if (!data) return invalid();
  return forwardSeo("POST", url, started, data);
}
export const GET = handle;
export const POST = handle;
