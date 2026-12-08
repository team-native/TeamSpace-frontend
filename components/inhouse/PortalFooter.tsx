"use client";

import Link from "next/link";
import { PROFILE_MENU, menuFor } from "./PortalHeader";
import { useMe } from "@/lib/session";

const HELP: [string, string][] = [
  ["운영진에게 문의", "/inhouse/community/inquiry"],
  ["운영 제안", "/inhouse/community/proposals"],
  ["구성원 활동 기준", "/inhouse/documents"],
];

const HOMEPAGE = "https://native-homepage.vercel.app";
const EMAIL = "team.native.official@gmail.com";

// 인하우스 모든 화면 아래 공통 푸터
export default function PortalFooter() {
  const { me } = useMe();
  const cols: [string, [string, string][]][] = [
    ["Inhouse", menuFor(me)],
    ["My Space", PROFILE_MENU.map(([label, , href]) => [label, href])],
    ["Help", HELP],
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-in">
        <div className="site-footer-brand">
          <b>Native</b>
          <p>각 플랫폼에 최적화된 자연스러운 경험을 디자인하고 구현하는 개발팀입니다.</p>
          <div className="site-footer-out">
            <a href={HOMEPAGE} target="_blank" rel="noreferrer">
              홈페이지 ↗
            </a>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>
        </div>
        <nav className="site-footer-cols" aria-label="푸터 메뉴">
          {cols.map(([title, links]) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="site-footer-bottom">
        <span>© {new Date().getFullYear()} Native · Inhouse</span>
        <span>구성원 전용 공간이에요. 화면 내용은 외부에 공유하지 말아 주세요.</span>
      </div>
    </footer>
  );
}
