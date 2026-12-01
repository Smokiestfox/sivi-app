import { notFound, redirect } from "next/navigation";
import { AdminError, requireAdmin } from "./service";

export async function requireAdminPage(next = "/admin") {
  try {
    return await requireAdmin();
  } catch (error) {
    if (error instanceof AdminError && error.status === 401) redirect(`/login?mode=admin&next=${encodeURIComponent(next)}`);
    if (error instanceof AdminError && error.status === 403) notFound();
    throw error;
  }
}
