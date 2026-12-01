import { handleOtpRoute } from "../../../../../server/auth/otp-route";
import { verifyOtp } from "../../../../../server/auth/otp";

import { recordAuth } from "../../../../../server/auth/events";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return recordAuth("otp_verify", await handleOtpRoute(request, verifyOtp));
}
