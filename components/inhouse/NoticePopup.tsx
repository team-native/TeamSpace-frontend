"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";
import type { Notice } from "@/lib/notices";

const KEY = "ts-notice-popup-hide";
const today = () => new Date().toLocaleDateString("sv-SE");

// 홈 공지 팝업: 아직 확인 안 한 필독 → 고정 공지 → 가장 최근 공지. "오늘 하루 보지 않기"는 이 브라우저에만 저장
export default function NoticePopup({ notices }: { notices: Notice[] | null }) {
  const [open, setOpen] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notices?.length) return;
    const pick = notices.find((n) => n.mustRead && !n.confirmedByMe) ?? notices.find((n) => n.pinned) ?? notices[0];
    if (!pick) return;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null") as { id: string; day: string } | null;
      if (saved?.id === pick.id && saved.day === today()) return;
    } catch {}
    setOpen(pick);
  }, [notices]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const hideToday = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ id: open.id, day: today() }));
    } catch {}
    setOpen(null);
  };
  const preview = open.body.length > 120 ? `${open.body.slice(0, 120).trim()}…` : open.body;

  // 헤더 바로 아래 둥근 카드로 띄운다. 홈 섹션 transform 에 fixed 가 갇히지 않도록 body 로 보낸다
  return createPortal(
    <section className="np-pop" role="dialog" aria-labelledby="np-title">
      <div className="np-pop-head">
        <span className={`np-tag ${open.mustRead ? "must" : ""}`}>{open.mustRead ? "필독 공지" : "공지"}</span>
        <span className="np-meta">{[open.author, open.date].filter(Boolean).join(" · ")}</span>
        <button type="button" className="np-close" aria-label="닫기" onClick={() => setOpen(null)}>
          <X aria-hidden />
        </button>
      </div>
      <Link className="np-pop-main" href={`/inhouse/community/notices/${encodeURIComponent(open.id)}`} onClick={() => setOpen(null)}>
        <h2 id="np-title">{open.title}</h2>
        {preview && <p className="np-body">{preview}</p>}
      </Link>
      <div className="np-actions">
        <button type="button" className="np-hide" onClick={hideToday}>
          오늘 하루 보지 않기
        </button>
        <Link className="np-go" href={`/inhouse/community/notices/${encodeURIComponent(open.id)}`} onClick={() => setOpen(null)}>
          공지 보기 <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>,
    document.body,
  );
}
