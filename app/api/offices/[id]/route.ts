// File: app/api/offices/[id]/route.ts
// Next 15: params ay Promise. Sa Next 14, palitan ng { params }: { params: { id: string } } at tanggalin ang await.
import type { NextRequest } from "next/server";
import { proxyToLaravel } from "@/lib/laravel-proxy";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return proxyToLaravel(request, `offices/${id}`, "PUT");
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return proxyToLaravel(request, `offices/${id}`, "DELETE");
}
