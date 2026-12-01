import { desc, notLike } from "drizzle-orm";
import AdminNav from "@/components/admin/AdminNav";
import { requireAdminPage } from "@/server/admin/access";
import { db } from "@/server/db/client";
import { authEvents, verificationRequests } from "@/server/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nhật ký đăng nhập | SiVi" };

const labels: Record<string, string> = {
  google_start: "Google · khởi tạo", google_callback: "Google · hoàn tất",
  admin_password: "Mật khẩu quản trị", otp_request: "OTP · gửi mã",
  otp_verify: "OTP · xác thực", logout: "Đăng xuất", admin_report: "Xử lý báo cáo",
};

export default async function AdminLoginPage() {
  await requireAdminPage("/admin/login");
  const [events, requests] = await Promise.all([
    db.select().from(authEvents).where(notLike(authEvents.flow, "forum_%")).orderBy(desc(authEvents.id)).limit(100),
    db.select({ id: verificationRequests.id, status: verificationRequests.status,
      attempts: verificationRequests.attempts, sentAt: verificationRequests.sentAt })
      .from(verificationRequests).orderBy(desc(verificationRequests.id)).limit(30),
  ]);
  const when = (date: Date) => date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  return <main className="mx-auto max-w-6xl px-5 py-12">
    <h1 className="text-3xl font-bold">Đăng nhập và nhật ký</h1>
    <AdminNav current="/admin/login" />
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-2xl border border-[#dce4dd] bg-white p-5">
        <h2 className="font-bold">Sự kiện xác thực gần đây</h2>
        {events.length ? <ul className="mt-3 divide-y divide-[#edf0eb]">{events.map((event) =>
          <li key={event.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
            <span>{labels[event.flow] ?? event.flow} · {event.outcome}</span>
            <time dateTime={event.createdAt.toISOString()}>{when(event.createdAt)}</time>
          </li>)}</ul> : <p className="mt-3 text-sm">Chưa có sự kiện.</p>}
      </section>
      <section className="rounded-2xl border border-[#dce4dd] bg-white p-5">
        <h2 className="font-bold">Yêu cầu OTP gần đây</h2>
        {requests.length ? <ul className="mt-3 divide-y divide-[#edf0eb]">{requests.map((request) =>
          <li key={request.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
            <span>#{request.id} · {request.status} · {request.attempts} lần thử</span>
            <time dateTime={request.sentAt.toISOString()}>{when(request.sentAt)}</time>
          </li>)}</ul> : <p className="mt-3 text-sm">Chưa có yêu cầu.</p>}
      </section>
    </div>
  </main>;
}
