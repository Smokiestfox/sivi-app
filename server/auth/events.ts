import { db } from "../db/client";
import { authEvents } from "../db/schema";

type AuthFlow = "google_start" | "google_callback" | "admin_password" | "otp_request" | "otp_verify" | "logout" | "admin_report" | "forum_posts" | "forum_comments" | "forum_votes" | "forum_reports";

export async function recordAuth<T extends Response>(flow: AuthFlow, response: T, succeeded = response.ok): Promise<T> {
  try {
    await db.insert(authEvents).values({ flow, outcome: succeeded ? "OK" : response.status === 303 ? "CALLBACK_FAILED" : `HTTP_${response.status}` });
  } catch (error) {
    console.error("Could not record authentication event", flow, error instanceof Error ? error.name : "UnknownError");
  }
  return response;
}
