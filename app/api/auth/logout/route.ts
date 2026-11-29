import { NextResponse } from "next/server";
import { destroySession, failServer } from "@/lib/auth";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ success: true });
  } catch (error) {
    return failServer("Logout error", error);
  }
}
