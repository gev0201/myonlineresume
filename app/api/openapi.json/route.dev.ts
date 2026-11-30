import { NextResponse } from "next/server";
import { openApiDocument } from "@/dev/openapi";

// Development only, see next.config.ts
export function GET() {
  return NextResponse.json(openApiDocument, { headers: { "Cache-Control": "no-store" } });
}
