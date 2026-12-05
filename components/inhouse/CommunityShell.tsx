"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import WdPage from "./WdPage";

// 홈의 '자주 찾는 곳' 카드와 같은 모양. [이름, 주소, 설명, 아이콘 path]
const TABS: [string, string, string, string][] = [
  ["게시판", "/inhouse/community", "팀 이야기 나누기", "M4 5h16v11H9l-5 4zM8 9h8M8 12h5"],
  ["운영 제안", "/inhouse/community/proposals", "운영을 바꿀 아이디어", "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"],
  ["문의·건의", "/inhouse/community/inquiry", "운영진에게 묻기", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01"],
  ["공지", "/inhouse/community/notices", "운영진 소식 모아 보기", "M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 9a3 3 0 0 1 0 6M19 6a7 7 0 0 1 0 12"],
];

export default function CommunityShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // 가장 길게 맞는 주소의 탭 (게시판은 나머지 전부)
  const current = TABS.slice(1).find(([, href]) => pathname.startsWith(href))?.[1] ?? TABS[0][1];
  return (
    <WdPage>
      <div className="wd-wrap wd-pb">
        <nav className="pf-community-cards" aria-label="커뮤니티">
          {TABS.map(([label, href, desc, icon]) => (
            <Link key={href} href={href} aria-current={current === href ? "page" : undefined} className={current === href ? "on" : ""}>
              <span className="hd-tile-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d={icon} />
                </svg>
              </span>
              <span>
                <b>{label}</b>
                <small>{desc}</small>
              </span>
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </WdPage>
  );
}
