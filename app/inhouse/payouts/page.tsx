"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import EmptyState from "@/components/inhouse/EmptyState";
import WdPage from "@/components/inhouse/WdPage";
import { Eyebrow } from "@/components/inhouse/ui";
import { won } from "@/lib/inhouse";
import { OPEN_PAYOUT, PAYOUT_STATUSES, PAYOUT_TONE, canSeePayouts, fetchPayouts, isFounder, type PayoutRequest, type PayoutStatus } from "@/lib/payouts";
import { useMe } from "@/lib/session";

const FILTERS: ("전체" | PayoutStatus)[] = ["전체", ...PAYOUT_STATUSES];

// 지급 요청함: FA 가 보낸 지급 요청과 Founder 의 처리 상태 · GET /payout-requests
export default function PayoutsPage() {
  const { me, loading: meLoading } = useMe();
  const [list, setList] = useState<PayoutRequest[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const allowed = canSeePayouts(me);
  const founder = isFounder(me);

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await fetchPayouts());
    } catch (e) {
      setError(e instanceof Error ? e.message : "지급 요청을 불러오지 못했어요.");
      setList((x) => x ?? []);
    }
  }, []);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  if (!meLoading && me && !allowed)
    return (
      <WdPage active="finance">
        <div className="wd-wrap wd-pb" style={{ paddingTop: 60 }}>
          <EmptyState icon="!" title="볼 수 없는 화면이에요" description="지급 요청은 FA와 Founder만 볼 수 있어요." />
        </div>
      </WdPage>
    );

  const all = list ?? [];
  const shown = all.filter((p) => filter === "전체" || p.status === filter);
  const open = all.filter((p) => OPEN_PAYOUT.includes(p.status));
  const openSum = open.reduce((s, p) => s + p.amount, 0);
  const paidThisMonth = all.filter((p) => p.status === "지급 완료" && p.paidAt.slice(0, 7) === new Date().toISOString().slice(0, 7));

  return (
    <WdPage active="finance">
      <div className="wd-wrap wd-pb">
        <div className="wd-crumb">
          <Link href="/inhouse/finance">재무</Link> › <b>지급 요청</b>
        </div>
        <div className="wd-sec-title" style={{ marginTop: 24 }}>
          <div>
            <Eyebrow>PAYOUT REQUESTS</Eyebrow>
            <h2>지급 요청</h2>
            <p className="wd-t10 wd-faint" style={{ margin: "6px 0 0" }}>
              {founder
                ? "FA가 승인한 비용이에요. 지급한 뒤 '지급 완료'로 처리해 주세요."
                : "승인한 비용을 Founder에게 지급 요청하고, 지급까지 여기서 확인해요."}
            </p>
          </div>
          {!founder && (
            <Link className="wd-btn line" href="/inhouse/requests?tab=received#box">
              결재함에서 보내기
            </Link>
          )}
        </div>

        {error && (
          <div className="wd-banner danger" role="alert" style={{ marginBottom: 14, padding: "12px 14px" }}>
            <span className="ico" style={{ width: 26, height: 26, fontSize: 11 }}>!</span>
            <p style={{ margin: 0, flex: 1 }}>{error}</p>
            <button type="button" className="wd-btn ghost sm" onClick={() => void load()}>
              다시 시도
            </button>
          </div>
        )}

        <div className="wd-grid g3" style={{ marginBottom: 22 }}>
          <div className="wd-card">
            <div className="wd-stat">
              <small>{founder ? "처리할 요청" : "지급 대기"}</small>
              <strong>{list ? `${open.length}건` : "…"}</strong>
            </div>
          </div>
          <div className="wd-card">
            <div className="wd-stat">
              <small>지급 대기 금액</small>
              <strong>{list ? `${won.format(openSum)}원` : "…"}</strong>
            </div>
          </div>
          <div className="wd-card">
            <div className="wd-stat">
              <small>이번 달 지급 완료</small>
              <strong>{list ? `${paidThisMonth.length}건` : "…"}</strong>
            </div>
          </div>
        </div>

        <div className="wd-chips" style={{ marginBottom: 14 }}>
          {FILTERS.map((s) => (
            <button type="button" key={s} className={`wd-chip ${filter === s ? "on" : ""}`} onClick={() => setFilter(s)}>
              {s} <small style={{ opacity: 0.6 }}>{s === "전체" ? all.length : all.filter((p) => p.status === s).length}</small>
            </button>
          ))}
        </div>

        {list === null ? (
          <div className="wd-muted wd-t11" aria-busy="true" style={{ padding: 40, textAlign: "center" }}>
            지급 요청을 불러오는 중…
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon="✓"
            title={filter === "전체" ? "아직 지급 요청이 없어요" : `${filter} 요청이 없어요`}
            description={founder ? "FA가 지급 요청을 보내면 알림으로 알려드려요." : "비용 결재를 최종 승인하면 지급 요청을 보낼 수 있어요."}
          />
        ) : (
          <div className="wd-card" style={{ padding: "4px 20px" }}>
            <div className="wd-list">
              {shown.map((p) => (
                <Link key={p.id} href={`/inhouse/payouts/${p.id}`} className="wd-li link" style={{ gridTemplateColumns: "84px 1fr auto auto" }}>
                  <span className={`wd-badge ${PAYOUT_TONE[p.status]}`} style={{ justifySelf: "start" }}>
                    {p.status}
                  </span>
                  <div>
                    <b>{p.title}</b>
                    <p>{[p.code, p.payee, `요청 ${p.requestedAt}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="wd-t9 wd-faint">{p.status === "지급 완료" ? `지급 ${p.paidAt}` : p.dueDate ? `희망일 ${p.dueDate}` : ""}</span>
                  <span className="r">
                    <strong>{won.format(p.amount)}원</strong>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </WdPage>
  );
}
