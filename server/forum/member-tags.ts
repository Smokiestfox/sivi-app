import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import { users } from "../db/schema";
import { ForumError } from "./errors";
import { mentionPattern } from "./mentions";

export async function normalizeTags(content: string, maxLength: number) {
  const ids = [...new Set(Array.from(content.matchAll(mentionPattern), (match) => Number(match[2])))];
  if (!ids.length) return content;
  if (ids.length > 10) throw new ForumError("VALIDATION_ERROR", "Có thể gắn thẻ tối đa 10 sinh viên.");
  const members = await db.select({ id: users.id, name: users.name }).from(users)
    .where(and(inArray(users.id, ids), eq(users.role, "student"), eq(users.isVerified, true)));
  const names = new Map(members.map(({ id, name }) => [id, name.replace(/[\[\]\r\n]/g, " ").trim() || "Sinh viên"]));
  const normalized = content.replace(mentionPattern, (_, label: string, rawId: string) => {
    const name = names.get(Number(rawId));
    return name ? `@[${name}](${rawId})` : `@${label}`;
  });
  if (normalized.length > maxLength) throw new ForumError("VALIDATION_ERROR", "Nội dung gắn thẻ vượt quá độ dài cho phép.");
  return normalized;
}
