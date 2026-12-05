"use client";

import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleQuestionMark, FolderOpen, History, Lock, PenLine, Search, Wallet, type LucideIcon } from "lucide-react";

// 글자 아이콘은 같은 크기 · 굵기의 선 아이콘으로 바꿔 그린다
const GLYPHS: Record<string, LucideIcon> = { "!": CircleAlert, "?": CircleQuestionMark, "✓": CircleCheck, "⌕": Search, "✎": PenLine, "₩": Wallet, "🔒": Lock, "↺": History, "◎": FolderOpen };
export const EMPTY_ICON_SIZE = 26;

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
  <div className="wd-card wd-empty" role="status">
  <span className="ill" aria-hidden="true">
  <span className="wd-empty-icon">
    {typeof icon === "string" && GLYPHS[icon]
      ? (() => {
          const Icon = GLYPHS[icon];
          return <Icon size={EMPTY_ICON_SIZE} strokeWidth={1.75} />;
        })()
      : icon}
  </span>
  </span>
    <b>{title}</b>
    <p>{description}</p>

      {actionLabel && onAction && (
        <button
          type="button"
          className="wd-btn line sm"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}