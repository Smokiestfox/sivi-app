import Link from "next/link";
import { count, desc, eq, isNotNull, like } from "drizzle-orm";
import AdminNav from "@/components/admin/AdminNav";
import { requireAdminPage } from "@/server/admin/access";
import { db } from "@/server/db/client";
import { authEvents, comments, posts, votes } from "@/server/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quản trị cộng đồng | SiVi" };

export default async function AdminCommunityPage() {
  await requireAdminPage("/admin/community");
  const [postTotals, commentTotals, replyTotals, voteTotals, recent, events] = await Promise.all([
    db.select({ value: count() }).from(posts),
    db.select({ value: count() }).from(comments),
    db.select({ value: count() }).from(comments).where(isNotNull(comments.parentId)),
    db.select({ value: count() }).from(votes),
    db.select({ id: posts.id, title: posts.title, status: posts.status, type: posts.postType,
      replies: count(comments.id) }).from(posts).leftJoin(comments, eq(comments.postId, posts.id))
      .groupBy(posts.id).orderBy(desc(posts.id)).limit(30),
    db.select().from(authEvents).where(like(authEvents.flow, "forum_%")).orderBy(desc(authEvents.id)).limit(40),
  ]);
  const stats = [
    ["Bài đăng", postTotals[0].value], ["Bình luận", commentTotals[0].value],
    ["Phản hồi", replyTotals[0].value], ["Lượt bình chọn", voteTotals[0].value],
  ] as const;
  return <main className="mx-auto max-w-6xl px-5 py-12">
    <h1 className="text-3xl font-bold">Bài đăng và thảo luận</h1>
    <AdminNav current="/admin/community" />
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map(([label, value]) => <div key={label} className="rounded-2xl border border-[#dce4dd] bg-white p-5">
        <dt className="text-sm font-medium">{label}</dt><dd className="mt-1 text-2xl font-bold">{value}</dd>
      </div>)}
    </dl>
    <section className="mt-6 rounded-2xl border border-[#dce4dd] bg-white p-5">
      <h2 className="font-bold">Bài đăng gần đây</h2>
      <ul className="mt-3 divide-y divide-[#edf0eb]">{recent.map((post) =>
        <li key={post.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          {post.status === "active" ? <Link href={`/posts/${post.id}`} className="font-semibold text-[#187b5b]">{post.title}</Link> : <span>{post.title}</span>}
          <span>#{post.id} · {post.type === "review" ? "Review" : "Tìm chỗ ở"} · {post.status === "active" ? "Hiển thị" : "Đã ẩn"} · {post.replies} bình luận</span>
        </li>)}</ul>
    </section>
    <section className="mt-6 rounded-2xl border border-[#dce4dd] bg-white p-5">
      <h2 className="font-bold">Lỗi xử lý cộng đồng gần đây</h2>
      <ul className="mt-3 divide-y divide-[#edf0eb]">
        {events.length === 0 && <li className="py-3 text-sm">Chưa ghi nhận lỗi dịch vụ.</li>}
        {events.map((event) => <li key={event.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          <span>{{ forum_posts: "Bài đăng", forum_comments: "Bình luận", forum_votes: "Bình chọn", forum_reports: "Báo cáo" }[event.flow] ?? event.flow} · {event.outcome}</span>
          <time dateTime={event.createdAt.toISOString()}>{event.createdAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</time>
        </li>)}
      </ul>
    </section>
  </main>;
}
