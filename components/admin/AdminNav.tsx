import Link from "next/link";

const pages = [
  { href: "/admin", label: "Báo cáo và kiểm duyệt" },
  { href: "/admin/community", label: "Bài đăng và thảo luận" },
  { href: "/admin/login", label: "Đăng nhập và nhật ký" },
];

export default function AdminNav({ current }: { current: string }) {
  return <nav aria-label="Quản trị" className="my-5 flex flex-wrap gap-2">
    {pages.map(({ href, label }) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
      className={`rounded-full px-4 py-2 text-sm font-semibold ${href === current ? "bg-[#187b5b] text-white" : "border border-[#dce4dd] bg-white text-[#187b5b]"}`}>{label}</Link>)}
  </nav>;
}
