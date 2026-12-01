"use client";

import { useRef, useState } from "react";

type Member = { id: number; name: string; university: string };
export default function MentionPicker({ onSelect, disabled }: { onSelect: (token: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Member[]>([]);
  const [status, setStatus] = useState("");
  const search = useRef<AbortController | null>(null);

  async function lookup(value: string) {
    search.current?.abort();
    setQuery(value);
    setResults([]);
    const term = value.trim();
    if (term.length < 2) { setStatus("Nhập ít nhất hai ký tự."); return; }
    const controller = new AbortController();
    search.current = controller;
    setStatus("Đang tìm…");
    try {
      const response = await fetch(`/api/members?q=${encodeURIComponent(term)}`, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const matches: Member[] = await response.json();
      if (controller.signal.aborted) return;
      setResults(matches);
      setStatus(matches.length ? "" : "Không tìm thấy sinh viên.");
    } catch {
      if (!controller.signal.aborted) setStatus("Không thể tìm sinh viên. Hãy thử lại.");
    }
  }

  return (
    <div className="mt-2 text-sm">
      <button type="button" disabled={disabled} aria-expanded={open}
        className="font-semibold text-[#187b5b]" onClick={() => setOpen(!open)}>@ Gắn thẻ sinh viên</button>
      {open && <div className="mt-2 rounded-xl border border-[#dce4dd] bg-white p-3">
        <input type="search" aria-label="Tìm sinh viên theo tên" placeholder="Tìm theo tên" maxLength={80}
          disabled={disabled} value={query} onChange={(event) => void lookup(event.target.value)}
          className="w-full rounded-lg border border-[#dce4dd] px-3 py-2"
        />
        {status && <p role="status" className="mt-2">{status}</p>}
        <ul>{results.map((member) => <li key={member.id}>
          <button type="button" disabled={disabled} className="w-full py-2 text-left hover:underline" onClick={() => {
            onSelect(`@[${member.name.replace(/[\]\[\r\n]/g, " ")}](${member.id})`);
            setOpen(false);
            setQuery("");
            setResults([]);
            setStatus("");
          }}>{member.name} <span className="text-xs text-[#64766e]">· {member.university}</span></button>
        </li>)}</ul>
      </div>}
    </div>
  );
}
