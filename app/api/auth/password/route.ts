import { authRoute } from "../../../../server/auth/config";
import { passwordLogin } from "../../../../server/auth/password";

import { recordAuth } from "../../../../server/auth/events";

export const runtime = "nodejs";
export async function POST(request: Request) {
  return recordAuth("admin_password", await authRoute(() => passwordLogin(request)));
}
