// Founder 지급 요청 (재정권한 분리제): FA 가 승인한 비용을 Founder 에게 지급해 달라고 요청하고, Founder 가 지급 후 완료로 처리한다
// /payout-requests · read · paid · hold · cancel — 서버 명세는 docs/payout-requests-api.md
import { useEffect, useState } from "react";
import { ApiError, api, toAttachments, type Attachment } from "./api";
import { shortTime } from "./approvals";
import type { Me } from "./session";
import type { Tone } from "./shared";

export type PayoutStatus = "지급 대기" | "확인함" | "지급 완료" | "보류" | "취소";
export const PAYOUT_STATUSES: PayoutStatus[] = ["지급 대기", "확인함", "지급 완료", "보류", "취소"];
export const PAYOUT_TONE: Record<PayoutStatus, Tone> = { "지급 대기": "orange", 확인함: "blue", "지급 완료": "green", 보류: "red", 취소: "" };
// Founder 가 아직 처리할 수 있는 상태
export const OPEN_PAYOUT: PayoutStatus[] = ["지급 대기", "확인함"];

export type PayoutRequest = {
  id: string;
  code: string;
  approvalId: string;
  approvalTitle: string;
  title: string;
  amount: number;
  purpose: string;
  payee: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  dueDate: string;
  memo: string;
  files: Attachment[];
  status: PayoutStatus;
  requestedBy: string;
  requestedById: string;
  requestedAt: string;
  readBy: string;
  readAt: string;
  paidBy: string;
  paidAt: string;
  paidAmount: number;
  paidNote: string;
  paidFiles: Attachment[];
  holdReason: string;
  heldAt: string;
  canceledAt: string;
};

const str = (v: unknown) => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));
const num = (v: unknown) => Number(v ?? 0) || 0;

export function toPayout(p: Record<string, unknown>): PayoutRequest {
  const status = (PAYOUT_STATUSES as string[]).includes(str(p.status)) ? (str(p.status) as PayoutStatus) : "지급 대기";
  return {
    id: str(p.id),
    code: str(p.code),
    approvalId: str(p.approvalId),
    approvalTitle: str(p.approvalTitle),
    title: str(p.title) || "제목 없는 지급 요청",
    amount: num(p.amount),
    purpose: str(p.purpose),
    payee: str(p.payee),
    bankName: str(p.bankName),
    accountHolder: str(p.accountHolder),
    accountNumber: str(p.accountNumber),
    dueDate: str(p.dueDate),
    memo: str(p.memo),
    files: toAttachments(p.files),
    status,
    requestedBy: str(p.requestedBy),
    requestedById: str(p.requestedById),
    requestedAt: shortTime(p.requestedAt),
    readBy: str(p.readBy),
    readAt: shortTime(p.readAt),
    paidBy: str(p.paidBy),
    paidAt: str(p.paidAt),
    paidAmount: num(p.paidAmount),
    paidNote: str(p.paidNote),
    paidFiles: toAttachments(p.paidFiles),
    holdReason: str(p.holdReason),
    heldAt: shortTime(p.heldAt),
    canceledAt: shortTime(p.canceledAt),
  };
}

// 지급 요청은 FA · Admin 이 보내고, Founder 가 받아서 지급한다. 목록은 셋 다 본다
export const isFounder = (me: Me | null) => !!me?.roles.includes("Founder");
export const canRequestPayout = (me: Me | null) => !!me?.roles.some((r) => ["Admin", "FA"].includes(r));
export const canSeePayouts = (me: Me | null) => isFounder(me) || canRequestPayout(me);

type Page = { items: Record<string, unknown>[]; nextCursor: string | null };

export async function fetchPayouts(query: { status?: string; approvalId?: string } = {}, max = 300): Promise<PayoutRequest[]> {
  const all: PayoutRequest[] = [];
  let cursor: string | null = null;
  do {
    const page: Page = await api<Page>("/payout-requests", { query: { ...query, cursor: cursor ?? undefined, limit: 100 } });
    all.push(...page.items.map(toPayout));
    cursor = page.nextCursor;
  } while (cursor && all.length < max);
  return all;
}

// 결재 하나에 걸린 지급 요청 중 취소되지 않은 것 (있으면 다시 보내지 않는다)
export async function fetchPayoutForApproval(approvalId: string): Promise<PayoutRequest | null> {
  const list = await fetchPayouts({ approvalId }, 20);
  return list.find((p) => p.status !== "취소") ?? null;
}

export const fetchPayout = async (id: string) => toPayout(await api<Record<string, unknown>>(`/payout-requests/${encodeURIComponent(id)}`));

export type PayoutInput = {
  approvalId: string;
  title: string;
  amount: number;
  purpose: string;
  payee: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  dueDate: string;
  memo: string;
  files: string[];
};

export const createPayout = (input: PayoutInput) => api<Record<string, unknown>>("/payout-requests", { method: "POST", body: input }).then(toPayout);

const act = (id: string, action: string, body?: unknown) =>
  api<Record<string, unknown>>(`/payout-requests/${encodeURIComponent(id)}/${action}`, { method: "POST", body }).then(toPayout);

// Founder 가 처음 열면 확인함으로 바뀐다 (FA 에게 읽음 알림)
export const markPayoutRead = (id: string) => act(id, "read");
export const markPayoutPaid = (id: string, body: { paidAt: string; paidAmount: number; note: string; files: string[] }) => act(id, "paid", body);
export const holdPayout = (id: string, reason: string) => act(id, "hold", { reason });
export const resumePayout = (id: string) => act(id, "resume");
export const cancelPayout = (id: string, reason: string) => act(id, "cancel", { reason });

// 서버에 지급 요청 기능이 붙었는지 한 번만 확인한다. 라우트가 없으면(404) 카드 · 메뉴를 숨긴다
let available: Promise<boolean> | null = null;
export function payoutsAvailable(): Promise<boolean> {
  available ??= api<Page>("/payout-requests", { query: { limit: 1 } })
    .then(() => true)
    .catch((e) => {
      // 403 은 라우트가 있는데 권한만 없는 것
      // 네트워크 오류면 다음에 다시 확인하고, 404 면 이번 접속 동안은 없는 걸로 둔다
      if (!(e instanceof ApiError) || e.status === 0) available = null;
      return e instanceof ApiError && e.status === 403;
    });
  return available;
}

export function usePayoutsAvailable(enabled: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void payoutsAvailable().then((v) => alive && setOn(v));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return enabled && on;
}
