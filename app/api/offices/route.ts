// File: app/api/offices/route.ts
import type { NextRequest } from "next/server";
import { proxyToLaravel } from "@/lib/laravel-proxy";

export const GET = (request: NextRequest) =>
  proxyToLaravel(request, "offices", "GET");

export const POST = (request: NextRequest) =>
  proxyToLaravel(request, "offices", "POST");
