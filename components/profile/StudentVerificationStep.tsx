"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function StudentVerificationStep({
  returnTo,
}: {
  returnTo: string;
}) {

  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const titleId = useId();

  useEffect(() => {
    if (!sentTo || !expiresAt) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [sentTo, expiresAt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await send(Boolean(sentTo));
  }

  async function send(verify: boolean) {
    if (busy) return;
    const target = sentTo || email.trim();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(verify ? "/api/auth/otp/verify" : "/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(verify ? { email: target, otp } : { email: target }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Không thể xác thực email. Vui lòng thử lại.");
      } else if (verify) {
        router.replace(returnTo);
        setSentTo("");
        setOtp("");
        router.refresh();
      } else {
        const duration = result.expiresInSeconds ?? 300;
        setExpiresAt(Date.now() + duration * 1000);
        setSecondsLeft(duration);
        setSentTo(target);
        setOtp("");
        setMessage(result.message);
      }
    } catch {
      setError("Không thể kết nối. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="text-xl font-bold">Xác thực email trường</h2>
            <form onSubmit={submit} className="mt-4 grid gap-3">
              {sentTo ? (
                <label className="grid gap-1 text-sm">
                  Mã OTP gửi đến {sentTo}
                  <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
                    maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value)}
                    className="rounded-xl border border-[#dce4dd] px-3 py-2" />
                </label>
              ) : (
                <label className="grid gap-1 text-sm">
                  Email trường
                  <input required type="email" autoComplete="email" maxLength={254} value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="rounded-xl border border-[#dce4dd] px-3 py-2" />
                </label>
              )}
              {message && <p role="status" className="text-sm">{message}</p>}
              {sentTo && <p className="text-sm tabular-nums text-[#64766e]">{secondsLeft > 0
                ? `Mã còn hiệu lực ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
                : "Mã đã hết hạn. Hãy gửi lại mã."}</p>}
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button type="submit" disabled={busy || Boolean(sentTo && secondsLeft === 0)}
                className="w-full rounded-xl bg-[#187b5b] px-4 py-3 font-bold text-white disabled:opacity-60">
                {busy ? "Đang xử lý…" : sentTo ? "Xác minh mã" : "Gửi mã OTP"}
              </button>
              {sentTo && (
                <div className="flex justify-center gap-4 text-sm font-semibold text-[#187b5b]">
                  <button type="button" disabled={busy} onClick={() => void send(false)}>Gửi lại mã</button>
                  <button type="button" disabled={busy}
                    onClick={() => { setSentTo(""); setOtp(""); setMessage(""); setError(""); }}>Đổi email</button>
                </div>
              )}
            </form>
    </section>
  );
}
