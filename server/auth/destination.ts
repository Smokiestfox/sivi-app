export function loginDestination(value: unknown, role?: string): string {
  if (typeof value === "string" && /^\/(?:profile|review|mentions|posts\/[1-9][0-9]*|admin(?:\/login|\/community)?)?$/.test(value)) return value;
  return role === "admin" ? "/admin" : "/";
}
