import LogoutButton from "./LogoutButton";
import Link from "next/link";
import { getCurrentUser } from "@/server/auth/current-user";
import StudentVerificationForm from "@/components/profile/StudentVerificationForm";

export default async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-50 border-b border-[#dddccf] bg-[#fffdf7]/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="SiVi - Tìm chỗ ở" className="text-2xl font-black tracking-tight text-[#187b5b]">
          sivi<span className="text-[#e7a65a]">.</span>
        </Link>
        <nav aria-label="Điều hướng chính" className="order-3 flex w-full items-center gap-5 overflow-x-auto text-sm font-semibold text-[#36564a] sm:order-none sm:w-auto">
          <Link href="/" className="whitespace-nowrap hover:text-[#187b5b]">Tìm chỗ ở</Link>
          <Link href="/review" className="whitespace-nowrap hover:text-[#187b5b]">Review địa điểm</Link>
          {user && <Link href="/profile" className="whitespace-nowrap hover:text-[#187b5b]">Nội dung của tôi</Link>}
          {user?.role === "student" && user.isVerified && <Link href="/mentions" className="whitespace-nowrap hover:text-[#187b5b]">Lượt nhắc</Link>}
          {user?.role === "admin" && <Link href="/admin" className="whitespace-nowrap hover:text-[#187b5b]">Quản trị</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          {user ? (
            <>
              <Link href="/profile" className="max-w-32 truncate text-sm font-semibold text-[#36564a] hover:text-[#187b5b] sm:max-w-48">{user.name}</Link>
              {user.role === "student" && user.isVerified ? (
                <span className="rounded-full bg-[#e7f3ed] px-3 py-1 text-xs font-bold text-[#187b5b]">Sinh viên</span>
              ) : user.role === "guest" ? (
                <StudentVerificationForm />
              ) : null}
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-[#187b5b] px-4 py-2 text-sm font-bold text-white">Đăng nhập</Link>
          )}
        </div>
      </div>
    </header>
  );
}
