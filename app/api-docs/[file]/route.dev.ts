import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  "swagger-ui.css": "text/css; charset=utf-8",
  "swagger-ui-bundle.js": "text/javascript; charset=utf-8",
  "init.js": "text/javascript; charset=utf-8",
};

/** The files of the documentation page; nothing else can be read. Development only. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!Object.hasOwn(TYPES, file)) return new NextResponse("Not found", { status: 404 });

  const content = await readFile(join(process.cwd(), "dev", "swagger", file));
  return new NextResponse(new Uint8Array(content), {
    headers: {
      "Content-Type": TYPES[file],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
