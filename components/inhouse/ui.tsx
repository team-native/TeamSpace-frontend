"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Tone } from "@/lib/shared";
import { MemberAvatar } from "./ProfileAvatar";
import { createPortal } from "react-dom";
import ModalPortal from "./ModalPortal";

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="wd-eyebrow">
      <i /> {children}
    </span>
  );
}

const AV_SIZE = { "": 34, sm: 24, lg: 64, xl: 96 } as const;

// 사람 아바타: 본인이 정한 사진, 없으면 기본 이미지 (이름 첫 글자는 쓰지 않는다)
export function Av({ name, memberId, size = "" }: { name: string; memberId?: string; id?: string; tone?: Tone; size?: "" | "sm" | "lg" | "xl" }) {
  return <MemberAvatar name={name} memberId={memberId} size={AV_SIZE[size]} />;
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
}

export function Modal({
  eyebrow,
  title,
  sub,
  size = "",
  onClose,
  footer,
  children,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  size?: "" | "sm" | "lg";
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEscape(onClose);
  return (
    <ModalPortal>
      <div className="wd-scope">
        <div className="wd-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <section className={`wd-modal ${size}`} role="dialog" aria-modal="true" aria-label={title}>
            <header>
              <div>
                <span>{eyebrow}</span>
                <h2>{title}</h2>
                {sub && <p>{sub}</p>}
              </div>
              <button type="button" className="wd-x" onClick={onClose} aria-label="닫기">
                ×
              </button>
            </header>
            <div className="wd-modal-body">{children}</div>
            {footer && <div className="wd-foot">{footer}</div>}
          </section>
        </div>
      </div>
    </ModalPortal>
  );
}

export function Confirm({
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEscape(onClose);
  return (
    <ModalPortal>
      <div className="wd-scope">
        <div className="wd-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <div className="wd-alert" role="alertdialog" aria-modal="true" aria-label={title}>
            <span className={`ico ${danger ? "red" : ""}`}>{danger ? "!" : "✓"}</span>
            <h2>{title}</h2>
            <p>{message}</p>
            <div className="wd-foot">
              <button type="button" className="wd-btn ghost" onClick={onClose}>
                취소
              </button>
              <button
                type="button"
                className="wd-btn"
                style={danger ? { background: "#f04452" } : undefined}
                onClick={onConfirm}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

// 화면 하단 토스트. show("문구") 로 띄우고 2초 뒤 사라짐
export function useToast() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // error: 실패 안내는 ✓ 대신 ! 로
  const show = useCallback((text: string, isError = false) => {
    setMessage(text);
    setError(isError);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), isError ? 3500 : 2000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  // 모달(body 로 portal) 위에도 보이도록 토스트도 body 에 붙인다
  const node =
    message && typeof document !== "undefined"
      ? createPortal(
          <div className="wd-scope">
            <div className={`wd-toast ${error ? "error" : ""}`} role={error ? "alert" : "status"}>
              <i>{error ? "!" : "✓"}</i>
              {message}
            </div>
          </div>,
          document.body,
        )
      : null;
  return { show, node };
}

export function useOutside<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, onClose]);
  return ref;
}

export async function copyLink(path?: string) {
  const url = path ? `${location.origin}${path}` : location.href;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // 클립보드 권한이 없으면 무시
  }
}
