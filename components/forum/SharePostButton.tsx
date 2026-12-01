"use client";

import { useState } from "react";

export default function SharePostButton({ postId }: { postId: number }) {
  const [status, setStatus] = useState("");
  return <div className="flex flex-wrap items-center gap-2 text-sm">
    <button type="button" className="rounded-full border border-[#dce4dd] px-3 py-2 font-semibold text-[#187b5b]"
      onClick={async () => {
        const url = new URL(`/posts/${postId}`, window.location.origin).href;
        try {
          await navigator.clipboard.writeText(url);
          setStatus("Đã sao chép liên kết.");
        } catch {
          setStatus("Hãy sao chép địa chỉ từ thanh URL.");
        }
      }}>Sao chép liên kết</button>
    {status && <span role="status">{status}</span>}
  </div>;
}
