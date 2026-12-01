import Link from "next/link";

export default function StudentVerificationForm({
  triggerLabel = "Xác thực sinh viên",
}: {
  triggerLabel?: string;
}) {
  return <Link href="/login" className="rounded-full border border-[#dce4dd] px-4 py-2 text-sm font-bold text-[#187b5b]">{triggerLabel}</Link>;
}
