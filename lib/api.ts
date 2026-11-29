import type { ValidationErrors } from "./validation";

export interface ApiResult {
  success: boolean;
  message?: string;
  errors?: ValidationErrors;
  redirectTo?: string;
}

/** Calls an API route from the browser; never throws. */
export async function callApi(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown
): Promise<ApiResult> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return await response.json();
  } catch {
    return { success: false, message: "An unexpected error occurred. Please try again." };
  }
}

export const messageOf = (result: ApiResult) =>
  result.message ?? "Please correct the highlighted fields.";
