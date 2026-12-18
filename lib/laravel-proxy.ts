// File: lib/laravel-proxy.ts
import { type NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";

const laravelUrl = process.env.LARAVEL_API_URL || "http://localhost:8000";

export async function proxyToLaravel(
  request: NextRequest,
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  const serviceToken = process.env.LARAVEL_SERVICE_TOKEN;
  if (!serviceToken) {
    return NextResponse.json(
      { success: false, message: "Service is not configured." },
      { status: 500 },
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    const body =
      method !== "GET" && contentType.includes("application/json")
        ? await request.text()
        : undefined;

    const response = await fetch(
      `${laravelUrl}/api/${path}${request.nextUrl.search}`,
      {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${serviceToken}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
          // TODO: kung may ipinapasa ang existing [id]/route.ts mo para sa
          // admin.session (cookie / X-Admin-Session header), idagdag dito.
        },
        body,
        cache: "no-store",
      },
    );

    const text = await response.text();

    if (text.includes("<!DOCTYPE") || text.includes("<html")) {
      return NextResponse.json(
        {
          success: false,
          message: "Laravel backend error",
          hint: "Check storage/logs/laravel.log",
        },
        { status: 500 },
      );
    }

    try {
      return NextResponse.json(JSON.parse(text), { status: response.status });
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON response from Laravel" },
        { status: 500 },
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to connect to Laravel backend",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
