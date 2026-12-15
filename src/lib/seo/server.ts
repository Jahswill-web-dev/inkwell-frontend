import axios from "axios";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAuthApiClient } from "@/lib/auth/backend";
import { AUTH_COOKIE_NAME } from "@/lib/auth/constants";
import { seoErrorSchema } from "./schema";

export async function forwardSeo<T extends z.ZodType>(
  method: "GET" | "POST",
  path: string,
  schema: T,
  data?: unknown,
): Promise<NextResponse> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      {
        error: {
          code: "authentication_required",
          message: "Sign in to continue.",
        },
      },
      { status: 401 },
    );
  }
  try {
    const response = await createAuthApiClient().request({
      method,
      url: path,
      ...(path.endsWith("/search") ? { timeout: 50000 } : {}),
      data,
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(schema.parse(response.data), {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const parsed = seoErrorSchema.safeParse(error.response.data);
      if (
        parsed.success &&
        error.response.status >= 400 &&
        (error.response.status < 500 ||
          (path.endsWith("/search") &&
            parsed.data.error.code === "search_integration"))
      ) {
        return NextResponse.json(parsed.data, {
          status: error.response.status,
        });
      }
    }
    return NextResponse.json(
      {
        error: {
          code: "audit_unavailable",
          message: "Audits are temporarily unavailable.",
        },
      },
      { status: 502 },
    );
  }
}
