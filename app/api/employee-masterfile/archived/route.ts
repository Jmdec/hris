// File: app/api/employee-masterfile/archived/route.ts
import type { NextRequest } from "next/server";
import { proxyToLaravel } from "@/lib/laravel-proxy";

export const GET = (request: NextRequest) =>
  proxyToLaravel(request, "employee-masterfile/archived", "GET");
