import { join } from "node:path";
import PDFDocument from "pdfkit";
import type { ResumeContent, ResumeRow } from "./resumeView";

const MARGIN = 50;
const INK = "#1a1a1a";
const GRAY = "#555555";
const AMBER = "#c07a3a";
const BORDER = "#e2e2dd";

// DejaVu covers Latin, Armenian and Cyrillic, which the standard PDF fonts do not
const font = (file: string) => join(process.cwd(), "assets", "fonts", file);

// Joined letters such as "fi" are lost when text is copied or read by recruiting software.
// pdfkit passes this to fontkit, which accepts an object although the types only list arrays.
const NO_LIGATURES = { liga: false } as unknown as PDFKit.Mixins.OpenTypeFeatures[];

/** Removes control characters, which have no place in a PDF. */
const clean = (text: string) => text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();

const period = (from: string, till: string | null, open: string) =>
  [from, till || open].filter(Boolean).join(" – ");

/** Creates the resume as an A4 PDF. */
export function createResumePdf(resume: ResumeRow, content: ResumeContent): Promise<Buffer> {
  const name = clean(`${resume.FirstName} ${resume.LastName}`);
  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    bufferPages: true,
    // Without this, pdfkit loads a standard font it does not need
    font: font("DejaVuSans.ttf"),
    lang: "en",
    info: { Title: `${name} - ${clean(resume.Title)}`, Author: name, Creator: "MyOnlineResume.am" },
  });

  const finished = new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.registerFont("regular", font("DejaVuSans.ttf"));
  doc.registerFont("bold", font("DejaVuSans-Bold.ttf"));
  const width = doc.page.width - MARGIN * 2;

  const write = (text: string, size: number, options: { bold?: boolean; color?: string; after?: number; indent?: number } = {}) => {
    const value = clean(text);
    if (!value) return;
    const indent = options.indent ?? 0;
    doc
      .font(options.bold ? "bold" : "regular")
      .fontSize(size)
      .fillColor(options.color ?? INK)
      .text(value, MARGIN + indent, doc.y, { width: width - indent, lineGap: 2, features: NO_LIGATURES });
    doc.y += options.after ?? 0;
  };

  /** Starts a new page unless this much space is left, so that headings stay with their text. */
  const keepTogether = (height: number) => {
    if (doc.y + height > doc.page.height - MARGIN) doc.addPage();
  };

  const section = (title: string) => {
    keepTogether(80);
    doc.y += 14;
    write(title, 13, { bold: true, color: AMBER, after: 3 });
    doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + width, doc.y).lineWidth(0.75).strokeColor(BORDER).stroke();
    doc.y += 8;
  };

  const bullet = (text: string) => {
    const value = clean(text);
    if (!value) return;
    doc.font("regular").fontSize(9.5);
    const height = doc.heightOfString(value, { width: width - 14, lineGap: 2, features: NO_LIGATURES });
    // Very long entries may still continue on the next page
    keepTogether(Math.min(height, 120));
    const { y } = doc;
    doc.circle(MARGIN + 4, y + 6, 1.5).fill(AMBER);
    doc.y = y;
    write(value, 9.5, { color: GRAY, after: 2, indent: 14 });
  };

  write(name, 22, { bold: true, after: 2 });
  write(resume.Title, 12, { color: AMBER, after: 5 });
  write([resume.Email, resume.Phone, resume.Address ?? ""].filter((v) => v.trim()).join("   |   "), 9, { color: GRAY });

  if (resume.Summary?.trim()) {
    section("Professional Summary");
    write(resume.Summary, 10, { color: GRAY });
  }

  if (content.experience.length > 0) {
    section("Work Experience");
    content.experience.forEach((job, i) => {
      keepTogether(60);
      if (i > 0) doc.y += 8;
      write(job.Role, 11, { bold: true });
      write([job.Company, period(job.StartFrom, job.Till, "Present")].filter(Boolean).join("   |   "), 9.5, { color: GRAY, after: 4 });
      (job.Responsibilities ?? []).forEach(bullet);
    });
  }

  if (content.education.length > 0) {
    section("Education");
    content.education.forEach((school, i) => {
      keepTogether(50);
      if (i > 0) doc.y += 8;
      write(school.Occupation || school.EducInstitution, 11, { bold: true });
      const details = [
        school.Occupation ? school.EducInstitution : "",
        school.Place,
        period(school.From, school.Till, ""),
      ];
      write(details.filter(Boolean).join("   |   "), 9.5, { color: GRAY });
    });
  }

  if (content.skills.length > 0) {
    section("Skills");
    content.skills.forEach((skill) => bullet(`${skill.name} (${skill.level})`));
  }

  if (content.languages.length > 0) {
    section("Languages");
    content.languages.forEach((language) => bullet(`${language.Language} (${language.Level})`));
  }

  if (content.certificates.length > 0) {
    section("Certificates & Certifications");
    content.certificates.forEach(bullet);
  }

  if (resume.Hobbies?.trim()) {
    section("Hobbies & Interests");
    write(resume.Hobbies, 10, { color: GRAY });
  }

  // Page numbers, only when there is more than one page
  const { count } = doc.bufferedPageRange();
  for (let i = 0; count > 1 && i < count; i++) {
    doc.switchToPage(i);
    // Writing below the bottom margin would otherwise add a page
    doc.page.margins.bottom = 0;
    doc
      .font("regular")
      .fontSize(8)
      .fillColor(GRAY)
      .text(`${i + 1} / ${count}`, MARGIN, doc.page.height - 35, { width, align: "right", lineBreak: false });
  }

  doc.end();
  return finished;
}
