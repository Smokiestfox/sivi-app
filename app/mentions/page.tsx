import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { comments, posts, users } from "@/server/db/schema";

export const metadata = { title: "Lượt nhắc | SiVi" };

export default async function MentionsPage() {
  const user = await getCurrentUser();
  if (user?.role !== "student" || !user.isVerified) redirect("/login?next=/mentions");
  const pattern = `@\\[[^\\]\\r\\n]{1,200}\\]\\(${user.id}\\)`;
  const [inPosts, inComments] = await Promise.all([
    db.select({ postId: posts.id, commentId: sql<null>`null`, title: posts.title, author: users.name, date: posts.updatedAt })
      .from(posts).innerJoin(users, eq(users.id, posts.authorId))
      .where(and(eq(posts.status, "active"), ne(users.id, user.id), sql`${posts.content} ~ ${pattern}`))
      .orderBy(desc(posts.updatedAt), desc(posts.id)).limit(50),
    db.select({ postId: posts.id, commentId: comments.id, title: posts.title, author: users.name, date: comments.updatedAt })
      .from(comments).innerJoin(posts, eq(posts.id, comments.postId)).innerJoin(users, eq(users.id, comments.authorId))
      .where(and(eq(posts.status, "active"), eq(comments.status, "active"), ne(users.id, user.id), sql`${comments.content} ~ ${pattern}`))
      .orderBy(desc(comments.updatedAt), desc(comments.id)).limit(50),
  ]);
  const items = [...inPosts, ...inComments].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 50);

  return <main className="mx-auto max-w-3xl px-5 py-12">
    <h1 className="text-3xl font-bold">Lượt nhắc</h1>
    <ul className="mt-5 divide-y divide-[#edf0eb] rounded-2xl border border-[#dce4dd] bg-white px-5">
      {items.length === 0 && <li className="py-5 text-sm">Bạn chưa được gắn thẻ.</li>}
      {items.map((item) => {
        const { commentId } = item;
        const target = commentId ? `?comments=${commentId - 1}#comment-${commentId}` : "";
        return <li className="py-4" key={commentId ? `comment-${commentId}` : `post-${item.postId}`}>
          <p className="text-sm">{item.author} đã gắn thẻ bạn {commentId ? "trong bình luận" : "trong bài đăng"}</p>
          <Link className="font-semibold text-[#187b5b] hover:underline" href={`/posts/${item.postId}${target}`}>{item.title}</Link>
        </li>;
      })}
    </ul>
  </main>;
}
