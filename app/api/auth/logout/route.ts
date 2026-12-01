import { authRoute } from "../../../../server/auth/config";
import { logout } from "../../../../server/auth/service";

import { recordAuth } from "../../../../server/auth/events";

export async function POST(request: Request) {
  return recordAuth("logout", await authRoute(() => logout(request)));
}
