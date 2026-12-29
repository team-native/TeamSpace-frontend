"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Attachments from "@/components/inhouse/Attachments";
import EmptyState from "@/components/inhouse/EmptyState";
import { FilePicker } from "@/components/inhouse/PayoutRequestModal";
import WdPage from "@/components/inhouse/WdPage";
import { Modal, useToast } from "@/components/inhouse/ui";
import { ApiError, type Attachment } from "@/lib/api";
import { won } from "@/lib/inhouse";
import {
  OPEN_PAYOUT,
  PAYOUT_TONE,
  canRequestPayout,
  cancelPayout,
  fetchPayout,
  holdPayout,
  isFounder,
  markPayoutPaid,
  markPayoutRead,
  resumePayout,
  type PayoutRequest,
} from "@/lib/payouts";
import { useMe } from "@/lib/session";

const errMsg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// GET /payout-requests/{id} · read · paid · hold · resume · cancel
export default function PayoutDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { me } = useMe();
  const [p, setP] = useState<PayoutRequest | null | undefined>(undefined);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [paidOpen, setPaidOpen] = useState(false);
  const [paid, setPaid] = useState({ paidAt: today(), amount: "", note: "" });
  const [paidFiles, setPaidFiles] = useState<Attachment[]>([]);
  const [holdOpen, setHoldOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const readSent = useRef(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setP(await fetchPayout(id));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setP(null);
      else setLoadError(errMsg(e, "지급 요청을 불러오지 못했어요."));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const founder = isFounder(me);
  // Founder 가 처음 열면 확인함으로 바꿔서 FA 가 읽었는지 알 수 있게 한다
  useEffect(() => {
    if (!founder || !p || p.status !== "지급 대기" || readSent.current) return;
    readSent.current = true;
    markPayoutRead(p.id)
      .then(setP)
      .catch(() => {});
  }, [founder, p]);

  if (loadError || !p)
    return (
      <WdPage active="finance">
        <div className="wd-wrap wd-pb" style={{ paddingTop: 60 }}>
          {loadError ? (
            <EmptyState icon="!" title="지급 요청을 불러오지 못했어요" description={loadError} actionLabel="다시 시도" onAction={() => void load()} />
          ) : p === null ? (
            <EmptyState icon="?" title="지급 요청을 찾을 수 없어요" description="FA와 Founder만 볼 수 있어요." actionLabel="지급 요청 목록" onAction={() => router.push("/inhouse/payouts")} />
          ) : (
            <div className="wd-muted wd-t11" aria-busy="true" style={{ padding: 48, textAlign: "center" }}>
              지급 요청을 불러오는 중…
            </div>
          )}
        </div>
      </WdPage>
    );

  const isOpen = OPEN_PAYOUT.includes(p.status);
  const canCancel = canRequestPayout(me) && (isOpen || p.status === "보류");
  const paidAmount = Number(paid.amount || p.amount) || 0;

  const run = async (fn: () => Promise<PayoutRequest>, done: string) => {
    setBusy(true);
    try {
      setP(await fn());
      toast.show(done);
    } catch (e) {
      toast.show(errMsg(e, "처리하지 못했어요."));
    } finally {
      setBusy(false);
    }
  };

  const steps = [
    { label: "지급 요청", who: p.requestedBy || "FA", at: p.requestedAt, done: true },
    { label: "Founder 확인", who: p.readBy || "Founder", at: p.readAt, done: !!p.readAt || p.status === "지급 완료" },
    { label: p.status === "보류" ? "보류" : p.status === "취소" ? "취소" : "지급 완료", who: p.paidBy || "Founder", at: p.status === "보류" ? p.heldAt : p.status === "취소" ? p.canceledAt : p.paidAt, done: !isOpen },
  ];

  return (
    <WdPage active="finance">
      <div className="wd-wrap wd-pb">
        <div className="wd-crumb">
          <Link href="/inhouse/finance">재무</Link> › <Link href="/inhouse/payouts">지급 요청</Link> › <b>{p.title}</b>
        </div>
        <div style={{ height: 24 }} />
        <div className="wd-side">
          <div className="wd-card" style={{ padding: 28 }}>
            <div className="wd-between" style={{ marginBottom: 22, flexWrap: "wrap" }}>
              <div>
                <span className={`wd-badge ${PAYOUT_TONE[p.status]}`}>{p.status}</span>
                <h2 style={{ margin: "12px 0 6px", fontSize: 24, letterSpacing: "-.04em" }}>{p.title}</h2>
                <span className="wd-t10 wd-faint">{[p.code, p.requestedBy, p.requestedAt].filter(Boolean).join(" · ")}</span>
              </div>
              <div className="wd-stat" style={{ textAlign: "right" }}>
                <small>{p.status === "지급 완료" ? "지급한 금액" : "지급 요청 금액"}</small>
                <strong>{won.format(p.status === "지급 완료" && p.paidAmount ? p.paidAmount : p.amount)}원</strong>
              </div>
            </div>

            {p.status === "보류" && p.holdReason && (
              <div className="wd-banner danger" style={{ marginBottom: 22 }}>
                <span className="ico" style={{ color: "var(--t-red)" }}>!</span>
                <div>
                  <b>보류 사유</b>
                  <p>{p.holdReason}</p>
                </div>
              </div>
            )}

            <div className="wd-card soft" style={{ padding: "18px 10px", marginBottom: 22 }}>
              <div className="wd-line">
                {steps.map((s) => (
                  <div key={s.label} className={s.done ? "done" : steps.find((x) => !x.done) === s ? "now" : ""}>
                    <span className="wd-av">{s.done ? "✓" : "·"}</span>
                    <b>
                      {s.label} · {s.who}
                    </b>
                    <small>{s.at}</small>
                  </div>
                ))}
              </div>
            </div>

            <dl className="wd-kv" style={{ marginBottom: 22 }}>
              <div>
                <dt>지급 대상</dt>
                <dd>{p.payee || "-"}</dd>
              </div>
              <div>
                <dt>지급 희망일</dt>
                <dd>{p.dueDate || "-"}</dd>
              </div>
              <div>
                <dt>입금 계좌</dt>
                <dd className="wd-row" style={{ gap: 8 }}>
                  {[p.bankName, p.accountNumber, p.accountHolder && `(${p.accountHolder})`].filter(Boolean).join(" ") || "-"}
                  {founder && p.accountNumber && (
                    <button
                      type="button"
                      className="wd-btn ghost sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(`${p.bankName} ${p.accountNumber}`);
                          toast.show("계좌번호를 복사했어요.");
                        } catch {
                          toast.show("복사하지 못했어요.");
                        }
                      }}
                    >
                      복사
                    </button>
                  )}
                </dd>
              </div>
              <div>
                <dt>근거 결재</dt>
                <dd>
                  {/* Founder 는 결재선에 없어서 결재 상세를 열 수 없다 → 제목만 */}
                  {!p.approvalId ? "-" : founder ? p.approvalTitle || "-" : <Link href={`/inhouse/requests/${p.approvalId}`}>{p.approvalTitle || "결재 보기"} →</Link>}
                </dd>
              </div>
              <div style={{ gridColumn: "1/-1" }}>
                <dt>지급 목적</dt>
                <dd style={{ fontWeight: 500, lineHeight: 1.7, whiteSpace: "pre-line" }}>{p.purpose || "-"}</dd>
              </div>
              {p.memo && (
                <div style={{ gridColumn: "1/-1" }}>
                  <dt>FA 전달 사항</dt>
                  <dd style={{ fontWeight: 500, lineHeight: 1.7, whiteSpace: "pre-line" }}>{p.memo}</dd>
                </div>
              )}
              {p.status === "지급 완료" && (
                <>
                  <div>
                    <dt>지급일</dt>
                    <dd>{p.paidAt}</dd>
                  </div>
                  <div>
                    <dt>지급 처리</dt>
                    <dd>{p.paidBy || "Founder"}</dd>
                  </div>
                  {p.paidNote && (
                    <div style={{ gridColumn: "1/-1" }}>
                      <dt>Founder 메모</dt>
                      <dd style={{ fontWeight: 500, lineHeight: 1.7, whiteSpace: "pre-line" }}>{p.paidNote}</dd>
                    </div>
                  )}
                </>
              )}
            </dl>

            {p.files.length ? <Attachments files={p.files} title="증빙" /> : <p className="wd-t10 wd-faint" style={{ margin: "8px 0 0" }}>첨부한 증빙이 없어요.</p>}
            {p.paidFiles.length > 0 && <Attachments files={p.paidFiles} title="이체 확인증" />}
          </div>

          <aside className="wd-stack">
            {founder && (isOpen || p.status === "보류") && (
              <section className="wd-card" style={isOpen ? { borderColor: "var(--t-cobalt)", boxShadow: "0 0 0 4px #3182f614" } : undefined}>
                <div className="wd-card-head">
                  <h3>지급 처리</h3>
                  <span className={`wd-badge ${isOpen ? "blue" : "red"}`}>{isOpen ? "내 차례" : "보류 중"}</span>
                </div>
                <p className="wd-t9 wd-faint" style={{ margin: "6px 0 14px" }}>
                  {isOpen ? "계좌로 보낸 뒤 지급 완료로 처리하면 FA에게 알림이 가요." : "보류를 풀면 다시 지급할 수 있어요."}
                </p>
                {isOpen ? (
                  <div className="wd-row">
                    <button type="button" className="wd-btn danger" style={{ flex: 1 }} disabled={busy} onClick={() => setHoldOpen(true)}>
                      보류
                    </button>
                    <button type="button" className="wd-btn blue" style={{ flex: 2 }} disabled={busy} onClick={() => setPaidOpen(true)}>
                      지급 완료 처리
                    </button>
                  </div>
                ) : (
                  <button type="button" className="wd-btn line full" disabled={busy} onClick={() => void run(() => resumePayout(p.id), "보류를 풀었어요.")}>
                    보류 풀기
                  </button>
                )}
              </section>
            )}
            {!founder && (
              <section className="wd-card">
                <h3 style={{ fontSize: 12 }}>요청 상태</h3>
                <p className="wd-t9 wd-faint" style={{ margin: "6px 0 14px" }}>
                  {p.status === "지급 대기"
                    ? "Founder가 아직 확인하지 않았어요."
                    : p.status === "확인함"
                      ? `Founder가 ${p.readAt}에 확인했어요. 지급을 기다리고 있어요.`
                      : p.status === "지급 완료"
                        ? "지급이 끝났어요. 이체 확인증을 확인해 주세요."
                        : p.status === "보류"
                          ? "Founder가 보류했어요. 사유를 확인하고 필요하면 취소 후 다시 보내 주세요."
                          : "취소된 요청이에요."}
                </p>
                <button type="button" className="wd-btn danger full" disabled={!canCancel || busy} onClick={() => setCancelOpen(true)}>
                  요청 취소
                </button>
              </section>
            )}
          </aside>
        </div>
      </div>

      {paidOpen && (
        <Modal
          eyebrow="PAID"
          title="지급 완료로 처리할까요?"
          sub="FA에게 지급 완료 알림이 가고, 재무 기록에 남아요."
          onClose={() => setPaidOpen(false)}
          footer={
            <>
              <button type="button" className="wd-btn ghost" onClick={() => setPaidOpen(false)}>
                취소
              </button>
              <button
                type="button"
                className="wd-btn blue"
                disabled={busy || !paid.paidAt || paidAmount <= 0}
                onClick={() => {
                  setPaidOpen(false);
                  void run(
                    () => markPayoutPaid(p.id, { paidAt: paid.paidAt, paidAmount, note: paid.note.trim(), files: paidFiles.map((f) => f.id) }),
                    "지급 완료로 처리했어요. FA에게 알림이 갔어요.",
                  );
                }}
              >
                지급 완료
              </button>
            </>
          }
        >
          <div className="wd-grid g2">
            <label className="wd-field">
              <span>지급일</span>
              <input className="wd-input" type="date" value={paid.paidAt} onChange={(e) => setPaid((x) => ({ ...x, paidAt: e.target.value }))} />
            </label>
            <label className="wd-field">
              <span>지급한 금액</span>
              <input
                className="wd-input"
                inputMode="numeric"
                value={`${won.format(paidAmount)}원`}
                onChange={(e) => setPaid((x) => ({ ...x, amount: e.target.value.replace(/[^\d]/g, "") || "0" }))}
              />
            </label>
          </div>
          {paidAmount !== p.amount && (
            <p className="wd-t9" style={{ margin: "-6px 0 12px", color: "var(--t-orange, var(--t-red))" }}>
              요청 금액 {won.format(p.amount)}원과 달라요. 메모에 이유를 남겨 주세요.
            </p>
          )}
          <label className="wd-field">
            <span>
              메모 <em>선택</em>
            </span>
            <textarea className="wd-input" style={{ minHeight: 64 }} maxLength={500} value={paid.note} onChange={(e) => setPaid((x) => ({ ...x, note: e.target.value }))} placeholder="수수료, 나눠 보낸 경우 등" />
          </label>
          <div className="wd-field" style={{ marginBottom: 0 }}>
            <span>
              이체 확인증 <em>선택 · 최대 10MB</em>
            </span>
            <FilePicker files={paidFiles} onChange={setPaidFiles} hint="이체 화면 캡처 · PDF" />
          </div>
        </Modal>
      )}

      {(holdOpen || cancelOpen) && (
        <Modal
          eyebrow={holdOpen ? "HOLD" : "CANCEL"}
          title={holdOpen ? "지급을 보류할까요?" : "지급 요청을 취소할까요?"}
          sub={holdOpen ? "부정 지출, 회계 오류, 금융 보안 문제 등 사유를 FA에게 알려 주세요." : "Founder에게 취소 알림이 가고, 되돌릴 수 없어요."}
          size="sm"
          onClose={() => {
            setHoldOpen(false);
            setCancelOpen(false);
          }}
          footer={
            <>
              <button
                type="button"
                className="wd-btn ghost"
                onClick={() => {
                  setHoldOpen(false);
                  setCancelOpen(false);
                }}
              >
                닫기
              </button>
              <button
                type="button"
                className="wd-btn"
                style={{ background: "#f04452" }}
                disabled={busy || (holdOpen && !reason.trim())}
                onClick={() => {
                  const hold = holdOpen;
                  setHoldOpen(false);
                  setCancelOpen(false);
                  void run(() => (hold ? holdPayout(p.id, reason.trim()) : cancelPayout(p.id, reason.trim())), hold ? "보류했어요. FA에게 사유가 전달됐어요." : "지급 요청을 취소했어요.");
                  setReason("");
                }}
              >
                {holdOpen ? "보류하기" : "요청 취소"}
              </button>
            </>
          }
        >
          <textarea className="wd-input" style={{ minHeight: 90 }} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={holdOpen ? "보류 사유를 적어주세요" : "취소 사유 (선택)"} />
        </Modal>
      )}
      {toast.node}
    </WdPage>
  );
}
