import crypto from "crypto";

/** Unique resume URL slug, e.g. armen-petrosyan-123-a3f9c21b */
export function generateSlug(firstName: string, lastName: string, userId: number): string {
  const name = `${firstName} ${lastName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = `${userId}-${crypto.randomBytes(4).toString("hex")}`;
  return `${name || "resume"}-${suffix}`;
}
