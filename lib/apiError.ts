/**
 * Extracts a readable error message from an axios error.
 * Handles both:
 *   { message: "..." }
 *   { errors: ["...", "..."] }
 */
export function getApiError(err: any, fallback = "Something went wrong."): string {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.join("\n");
  }
  if (typeof data.message === "string" && data.message) {
    return data.message;
  }
  return fallback;
}
