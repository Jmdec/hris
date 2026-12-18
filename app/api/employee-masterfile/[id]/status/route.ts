// File: app/api/employee-masterfile/[id]/status/route.ts
import type { NextRequest } from "next/server";
import { proxyToLaravel } from "@/lib/laravel-proxy";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return proxyToLaravel(request, `employee-masterfile/${id}/status`, "PATCH");
}
