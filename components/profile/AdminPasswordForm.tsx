"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminPasswordForm({ destination }: { destination: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) { setError(result?.error?.message ?? "Không thể đăng nhập."); return; }
      router.push(destination);
      router.refresh();
    } catch { setError("Không thể kết nối. Vui lòng thử lại."); }
    finally { setBusy(false); }
  }
  const inputClass = "mt-2 w-full rounded-xl border border-[#dce4dd] bg-white px-4 py-3";
  return (
      <form onSubmit={submit} className="space-y-4 border-t border-[#dce4dd] pt-5">
        <h2 className="text-lg font-bold">Tài khoản quản trị</h2>
        <label className="block">Email<input className={inputClass} name="email" type="email" autoComplete="username" required maxLength={254} /></label>
        <label className="block">Mật khẩu<input className={inputClass} name="password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-[#187b5b] px-4 py-3 font-bold text-white disabled:opacity-50">{busy ? "Đang đăng nhập…" : "Đăng nhập quản trị"}</button>
      </form>
  );
}
