import { NextRequest, NextResponse } from "next/server";
import { fail, failServer, requireApiUser } from "@/lib/auth";
import { createResumePdf } from "@/lib/resumePdf";
import { getResume, getResumeContent } from "@/lib/resumeView";

/** Downloads a resume as PDF, for signed-in users who may see it. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const user = await requireApiUser();
    if (user instanceof NextResponse) return user;

    const found = await getResume((await params).slug);
    if (!found) return fail("Resume not found.", 404);

    const { resume } = found;
    const pdf = await createResumePdf(resume, await getResumeContent(resume));

    // Plain name for old clients, full name (any alphabet) for current ones
    const name = `${resume.FirstName} ${resume.LastName} - ${resume.Title}`.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim();
    const ascii = name.replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").replace(/^[\s-]+|[\s-]+$/g, "");
    const encoded = encodeURIComponent(name.toWellFormed()).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${ascii || "resume"}.pdf"; filename*=UTF-8''${encoded}.pdf`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return failServer("PDF error", error);
  }
}
