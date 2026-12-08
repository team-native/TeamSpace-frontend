"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import WdPage from "@/components/inhouse/WdPage";
import EmptyState from "@/components/inhouse/EmptyState";
import { Eyebrow, Modal, useToast } from "@/components/inhouse/ui";
import { ApiError } from "@/lib/api";
import {
  CONNECTION_TEXT,
  canConfirm,
  commitBankImports,
  fetchBankAccount,
  fetchBankImports,
  fetchLinkableProjects,
  isOpen,
  reviewBankImport,
  syncBank,
  type BankAccount,
  type BankImport,
} from "@/lib/bank";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const stamp = (iso: string) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const FILTERS = [
  ["확인할 거래", isOpen],
  ["반영 대기", (b: BankImport) => b.status === "확인 완료"],
  ["끝난 거래", (b: BankImport) => b.status === "이미 반영됨" || b.status === "제외"],
] as const;

const TONE: Record<string, string> = { "확인 필요": "orange", "자동 매칭": "blue", "확인 완료": "green", 제외: "", "이미 반영됨": "dark" };

export default function BankImportsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<BankImport[] | null>(null);
  const [account, setAccount] = useState<BankAccount | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [filter, setFilter] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [linking, setLinking] = useState<BankImport | null>(null);
  const [projects, setProjects] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setRows(await fetchBankImports());
    } catch (e) {
      setError({ status: e instanceof ApiError ? e.status : 0, message: e instanceof Error ? e.message : "은행 거래를 불러오지 못했어요." });
    }
    // 계좌 상태는 못 불러와도 거래 목록은 보여 준다
    fetchBankAccount().then(setAccount, () => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const all = rows ?? [];
  const list = all.filter(FILTERS[filter][1]);
  const confirmed = all.filter((b) => b.status === "확인 완료");
  const sum = (d: "입금" | "출금") => confirmed.filter((b) => b.direction === d).reduce((n, b) => n + b.amount, 0);

  const review = async (b: BankImport, action: "confirm" | "unconfirm" | "exclude" | { link: string }) => {
    if (busy) return;
    setBusy(b.id);
    try {
      const r = await reviewBankImport(
        b.id,
        action === "confirm" ? { confirm: true } : action === "exclude" ? { exclude: true } : typeof action === "object" ? { matchedProject: action.link } : {},
      );
      setRows((prev) => prev?.map((x) => (x.id === b.id ? { ...x, status: r.status || x.status, matchedProject: r.matchedProject || x.matchedProject } : x)) ?? prev);
      toast.show(
        action === "confirm"
          ? "확인했어요. 반영 대기로 옮겼어요"
          : action === "unconfirm"
            ? "확인을 취소했어요"
            : action === "exclude"
              ? "반영 대상에서 제외했어요"
              : `${action.link}에 연결했어요. 확인을 눌러 주세요`,
      );
    } catch (e) {
      toast.show(e instanceof Error ? e.message : "처리하지 못했어요.");
    } finally {
      setBusy(null);
    }
  };

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const r = await syncBank();
      toast.show(r.imported > 0 ? `새 거래 ${r.imported}건을 불러왔어요` : "새 거래가 없어요");
      await load();
    } catch (e) {
      toast.show(e instanceof Error ? e.message : "은행 거래를 불러오지 못했어요.");
      fetchBankAccount().then(setAccount, () => {});
    } finally {
      setSyncing(false);
    }
  };

  const commit = async () => {
    if (committing || !confirmed.length) return;
    setCommitting(true);
    try {
      const r = await commitBankImports(confirmed.map((b) => b.id));
      toast.show(`${r.committed}건을 재정에 반영했어요 (수금 ${r.receipts} · 지출 ${r.expenses})`);
      await load();
    } catch (e) {
      toast.show(e instanceof Error ? e.message : "반영하지 못했어요.");
    } finally {
      setCommitting(false);
    }
  };

  const openLink = (b: BankImport) => {
    setLinking(b);
    if (!projects) fetchLinkableProjects().then(setProjects, () => setProjects([]));
  };

  if (error?.status === 403) {
    return (
      <WdPage active="finance">
        <div className="wd-wrap wd-pb">
          <EmptyState
            icon="🔒"
            title="은행 거래는 FA · 관리자만 볼 수 있어요"
            description="필요하면 운영진에게 요청해 주세요."
            actionLabel="재무 현황으로"
            onAction={() => (window.location.href = "/inhouse/finance")}
          />
        </div>
      </WdPage>
    );
  }

  return (
    <WdPage active="finance">
      <div className="wd-wrap wd-pb">
        <div className="wd-crumb">
          <Link href="/inhouse/finance">재무</Link> › <b>은행 거래</b>
        </div>

        <section className="wd-hero sm">
          <div>
            <Eyebrow>BANK</Eyebrow>
            <h1>은행 거래</h1>
            <p>연결된 계좌에서 거래를 불러와 확인하고, 재정에 반영해요.</p>
          </div>
        </section>

        <div className="wd-card bk-account">
          <div className="bk-account-main">
            <span className={`wd-badge ${account?.status === "connected" ? "green" : account?.configured ? "blue" : ""}`}>
              {account ? (CONNECTION_TEXT[account.status] ?? account.status) : "확인 중"}
            </span>
            <b>{account ? [account.alias, account.accountNumber].filter(Boolean).join(" · ") || "연결된 계좌 없음" : "계좌 상태를 불러오는 중이에요"}</b>
            {account && (
              <small>
                {account.lastSyncedAt ? `마지막 불러오기 ${stamp(account.lastSyncedAt)}` : "아직 불러온 적 없어요"} · 이번 달 입금 {account.inbound} · 출금 {account.outbound}
              </small>
            )}
            {!!account?.failures && <small className="bk-warn">최근 불러오기가 {account.failures}번 연달아 실패했어요.</small>}
          </div>
          <button type="button" className="wd-btn" disabled={syncing || !account?.configured} onClick={sync}>
            {syncing ? "불러오는 중…" : "새 거래 불러오기"}
          </button>
        </div>

        {error && (
          <div className="wd-banner danger" style={{ margin: "18px 0" }}>
            <span className="ico">!</span>
            <div>
              <b>{error.message}</b>
            </div>
            <button type="button" className="wd-btn sm" onClick={load}>
              다시 시도
            </button>
          </div>
        )}

        <div className="wd-between" style={{ margin: "28px 0 12px", flexWrap: "wrap", gap: 12 }}>
          <div className="wd-tabs">
            {FILTERS.map(([label, f], i) => (
              <button type="button" key={label} className={filter === i ? "on" : ""} onClick={() => setFilter(i)}>
                {label}
                <small>{all.filter(f).length}</small>
              </button>
            ))}
          </div>
          {confirmed.length > 0 && (
            <div className="bk-commit">
              <span className="wd-t9 wd-faint">
                입금 {won(sum("입금"))} · 출금 {won(sum("출금"))}
              </span>
              <button type="button" className="wd-btn sm" disabled={committing} onClick={commit}>
                {committing ? "반영 중…" : `확인한 ${confirmed.length}건 재정에 반영`}
              </button>
            </div>
          )}
        </div>

        {!rows && !error ? (
          <p className="wd-t11 wd-faint" aria-busy="true">
            은행 거래를 불러오는 중이에요…
          </p>
        ) : list.length > 0 ? (
          <ul className="bk-list">
            {list.map((b) => (
              <li key={b.id} className="wd-card">
                <div className="bk-row">
                  <div className="bk-main">
                    <div className="bk-top">
                      <b>{b.counterparty || "상대 없음"}</b>
                      <span className={`wd-badge ${TONE[b.status] ?? ""}`}>{b.status}</span>
                    </div>
                    <small>
                      {stamp(b.date)} · {b.matchedProject ? `연결: ${b.matchedProject}` : b.direction === "입금" ? "연결된 수주 계약 없음" : "지출로 반영돼요"}
                      {b.committedAt && ` · ${stamp(b.committedAt)} ${b.committedBy} 반영`}
                    </small>
                  </div>
                  <strong className={b.direction === "입금" ? "bk-in" : "bk-out"}>
                    {b.direction === "입금" ? "+" : "-"}
                    {won(b.amount)}
                  </strong>
                </div>
                {(isOpen(b) || b.status === "확인 완료") && (
                  <div className="bk-actions">
                    {isOpen(b) && b.direction === "입금" && (
                      <button type="button" className="wd-btn line sm" disabled={busy === b.id} onClick={() => openLink(b)}>
                        {b.matchedProject ? "계약 바꾸기" : "계약 연결"}
                      </button>
                    )}
                    {isOpen(b) && (
                      <>
                        <button type="button" className="wd-btn line sm" disabled={busy === b.id} onClick={() => review(b, "exclude")}>
                          제외
                        </button>
                        <button type="button" className="wd-btn sm" disabled={busy === b.id || !canConfirm(b)} onClick={() => review(b, "confirm")}>
                          확인
                        </button>
                      </>
                    )}
                    {b.status === "확인 완료" && (
                      <button type="button" className="wd-btn line sm" disabled={busy === b.id} onClick={() => review(b, "unconfirm")}>
                        확인 취소
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : error ? null : (
          <EmptyState
            icon="✓"
            title={filter === 0 ? "확인할 거래가 없어요" : filter === 1 ? "반영 대기 중인 거래가 없어요" : "끝난 거래가 없어요"}
            description={filter === 0 ? "새 거래 불러오기를 눌러 은행에서 최신 거래를 가져와 보세요." : "확인할 거래 탭에서 거래를 확인해 주세요."}
          />
        )}
      </div>

      {linking && (
        <Modal
          eyebrow="계약 연결"
          title={`${linking.counterparty || "상대 없음"} +${won(linking.amount)}`}
          sub="이 입금이 들어온 수주 계약을 골라 주세요"
          size="sm"
          onClose={() => setLinking(null)}
        >
          {!projects ? (
            <p className="wd-t11 wd-faint">계약 목록을 불러오는 중이에요…</p>
          ) : projects.length === 0 ? (
            <p className="wd-t11 wd-faint">연결할 수주 계약이 없어요. 수금 내역에 먼저 등록해 주세요.</p>
          ) : (
            <ul className="bk-pick">
              {projects.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    className={linking.matchedProject === p ? "on" : ""}
                    onClick={() => {
                      const b = linking;
                      setLinking(null);
                      review(b, { link: p });
                    }}
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
      {toast.node}
    </WdPage>
  );
}
