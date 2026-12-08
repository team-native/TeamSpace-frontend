"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { fetchAdminCounts } from "@/lib/admin-api";
import { isStaff, useMe } from "@/lib/session";
import EmptyState from "./EmptyState";
import { Eyebrow } from "./ui";
import WdPage from "./WdPage";
import "@/app/admin.css";

type Counts = { inquiries?: number; reports?: number; income?: number; signups?: number };

// 앱 "운영 관리"처럼 묶고, 역할마다 할 수 있는 메뉴만 보여 준다
type Role = "Admin" | "Leader" | "FA";
type NavItem = [label: string, href: string, roles: Role[], count?: keyof Counts];
const ALL: Role[] = ["Admin", "Leader", "FA"];
const NAV: [group: string, items: NavItem[]][] = [
  ["", [["대시보드", "/inhouse/admin", ALL]]],
  [
    "소통",
    [
      ["공지 쓰기", "/inhouse/admin/notices/new", ALL],
      ["문의 받은함", "/inhouse/admin/inquiries", ALL, "inquiries"],
      ["신고 관리", "/inhouse/admin/reports", ["Admin"], "reports"],
      ["일정 등록", "/inhouse/admin/events/new", ["Admin"]],
      ["문서 개정", "/inhouse/admin/documents/new", ["Admin"]],
    ],
  ],
  [
    "구성원",
    [
      ["가입 요청", "/inhouse/admin/signups", ["Admin"], "signups"],
      ["멤버 · 권한", "/inhouse/admin/members", ["Admin"]],
    ],
  ],
  [
    "재정",
    [
      ["수주 · 입금", "/inhouse/admin/income", ["Admin", "FA"], "income"],
      ["은행 거래", "/inhouse/admin/bank", ["Admin", "FA"]],
      ["재무 설정", "/inhouse/admin/finance-settings", ["Admin", "FA"]],
    ],
  ],
];

// 메뉴 숫자는 화면을 옮겨 다녀도 한 번만 불러온다. 처리하고 나면 refreshAdminCounts 로 다시
let cached: Counts | null = null;
let pending: Promise<Counts> | null = null;
const listeners = new Set<(c: Counts) => void>();

export function refreshAdminCounts() {
  pending = fetchAdminCounts()
    .catch(() => ({}))
    .then((c) => {
      cached = c;
      pending = null;
      listeners.forEach((l) => l(c));
      return c;
    });
  return pending;
}

function useAdminCounts(enabled: boolean): Counts {
  const [counts, setCounts] = useState<Counts>(cached ?? {});
  useEffect(() => {
    if (!enabled) return;
    listeners.add(setCounts);
    if (!cached && !pending) refreshAdminCounts();
    return () => {
      listeners.delete(setCounts);
    };
  }, [enabled]);
  return counts;
}

const section = (href: string) => href.split("/").slice(0, 4).join("/");

// 운영 관리 공통 틀: 왼쪽 메뉴 + 제목 영역. 서버 역할 Admin · Leader · FA 만 들어올 수 있음
export default function AdminShell({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { me } = useMe();
  const counts = useAdminCounts(isStaff(me));

  if (!isStaff(me)) {
    return (
      <WdPage>
        <div className="wd-wrap wd-pb" style={{ paddingTop: 80 }}>
          <EmptyState icon="!" title="운영진만 볼 수 있어요" description="관리자 · Leader · FA 역할에게만 열려 있어요." actionLabel="홈으로" onAction={() => router.push("/inhouse")} />
        </div>
      </WdPage>
    );
  }

  return (
    <WdPage>
      <div className="wd-admin">
        <aside>
          <div className="wd-row" style={{ gap: 8, padding: "0 12px 22px" }}>
            <span className="wd-badge dark">ADMIN</span>
            <b className="wd-t12">운영 관리</b>
          </div>
          <nav className="wd-toc wd-toc-groups" aria-label="운영 관리 메뉴">
            {NAV.map(([group, items]) => {
              const mine = items.filter(([, , roles]) => roles.some((r) => me?.roles.includes(r)));
              if (!mine.length) return null;
              return (
                <div key={group || "home"} className="wd-toc-group">
                  {group && <span className="wd-toc-title">{group}</span>}
                  {mine.map(([label, href, , key]) => {
                    const count = key ? counts[key] : undefined;
                    const on = href === "/inhouse/admin" ? pathname === href : pathname.startsWith(section(href));
                    return (
                      <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
                        {label}
                        {!!count && <b>{count}</b>}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
          <p className="wd-t9 wd-faint" style={{ padding: "22px 12px 0", lineHeight: 1.6 }}>
            역할에 맞는 메뉴만 보여요. Leader는 공지 · 문의, FA는 재정까지 볼 수 있어요.
          </p>
        </aside>
        <main>
          <div className="wd-between" style={{ alignItems: "flex-end", marginBottom: 26, gap: 16, flexWrap: "wrap" }}>
            <div>
              <Eyebrow>ADMIN</Eyebrow>
              <h1 style={{ margin: "14px 0 8px", fontSize: 30, letterSpacing: "-.06em", fontWeight: 620 }}>{title}</h1>
              {sub && <p className="wd-t11 wd-muted" style={{ margin: 0 }}>{sub}</p>}
            </div>
            {right}
          </div>
          {children}
        </main>
      </div>
    </WdPage>
  );
}

// 설명이 붙은 켜고 끄기 줄
export function AdminToggle({ on, label, desc, disabled, onChange }: { on: boolean; label: string; desc?: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="wd-between" style={{ padding: "12px 0", borderBottom: "1px solid var(--wd-line)" }}>
      <div>
        <b className="wd-t11" style={{ fontWeight: 620 }}>{label}</b>
        {desc && <p className="wd-t9 wd-faint" style={{ margin: "3px 0 0" }}>{desc}</p>}
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`wd-toggle ${on ? "on" : ""}`} onClick={() => onChange(!on)} />
    </div>
  );
}
