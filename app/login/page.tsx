import Link from "next/link";
import AdminPasswordForm from "@/components/profile/AdminPasswordForm";
import StudentVerificationStep from "@/components/profile/StudentVerificationStep";
import { getCurrentUser } from "@/server/auth/current-user";
import { loginDestination } from "@/server/auth/destination";

export const metadata = { title: "Đăng nhập và xác thực | SiVi" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string; error?: string; mode?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const destination = loginDestination(params.next, user?.role);
  const adminDestination = destination.startsWith("/admin") ? destination : "/admin";
  return (
    <main className="min-h-screen bg-[#fffdf7] px-5 py-16 text-[#18352d]">
      <section className="mx-auto max-w-md space-y-6 rounded-3xl border border-[#dce4dd] bg-white p-8">
        <Link href="/" className="font-bold text-[#187b5b]">SiVi</Link>
        <h1 className="text-3xl font-bold">Đăng nhập và xác thực</h1>
        {params.error && <p role="alert" className="text-sm text-red-700">Đăng nhập Google chưa hoàn tất. Vui lòng thử lại.</p>}
        {user?.role === "guest" ? <>
          <p className="text-sm">Bạn đang đăng nhập với tên {user.name}.</p>
          <StudentVerificationStep returnTo={destination} />
          <Link href={destination} className="text-sm text-[#187b5b]">Xác thực sau</Link>
        </> : user ? <Link href={destination} className="font-semibold text-[#187b5b]">Tiếp tục với {user.name}</Link> : <>
          <a className="block rounded-full bg-[#187b5b] px-4 py-3 text-center font-bold text-white"
            href={`/api/auth/google?next=${encodeURIComponent(destination)}`}>Tiếp tục bằng Google</a>
        </>}
        {(!user || (params.mode === "admin" && user.role !== "admin")) && <details open={params.mode === "admin"}>
            <summary className="mb-4 cursor-pointer text-sm font-semibold">Đăng nhập bằng tài khoản quản trị</summary>
            <AdminPasswordForm destination={adminDestination} />
        </details>}
      </section>
    </main>
  );
}
