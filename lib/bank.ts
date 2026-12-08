// 은행 연동 (FA · Admin): 계좌 상태 · 새 거래 불러오기 · 확인/제외 · 재정 반영. iOS BankImport 와 같은 흐름
import { api } from "./api";
import { fetchReceipts } from "./finance";

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));
const num = (v: unknown) => Number(v ?? 0) || 0;

export type BankStatus = "확인 필요" | "자동 매칭" | "확인 완료" | "제외" | "이미 반영됨";
export type BankImport = {
  id: string;
  date: string;
  counterparty: string;
  amount: number;
  direction: "입금" | "출금";
  matchedProject: string;
  status: BankStatus;
  committedAt: string;
  committedBy: string;
};

export const isOpen = (b: BankImport) => b.status === "확인 필요" || b.status === "자동 매칭";
// 입금은 연결된 수주 계약이 있어야 확인할 수 있다. 출금은 바로 확인
export const canConfirm = (b: BankImport) => isOpen(b) && (b.direction === "출금" || !!b.matchedProject);

const toImport = (r: Raw): BankImport => ({
  id: str(r.rowId ?? r.id),
  date: str(r.date),
  counterparty: str(r.counterparty),
  amount: num(r.amount),
  direction: str(r.direction) === "출금" ? "출금" : "입금",
  matchedProject: str(r.matchedProject),
  status: (["확인 필요", "자동 매칭", "확인 완료", "제외", "이미 반영됨"].includes(str(r.status)) ? str(r.status) : "확인 필요") as BankStatus,
  committedAt: str(r.committedAt),
  committedBy: str(r.committedBy),
});

export async function fetchBankImports() {
  const page = await api<{ items: Raw[] }>("/finance/bank-imports", { query: { limit: 100 } });
  return page.items.map(toImport);
}

// action: 확인 · 확인 취소 · 제외 · 계약 연결
export async function reviewBankImport(id: string, body: { confirm?: boolean; exclude?: boolean; matchedProject?: string }) {
  const r = await api<Raw>(`/finance/bank-imports/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { confirm: !!body.confirm, exclude: !!body.exclude, ...(body.matchedProject ? { matchedProject: body.matchedProject } : {}) },
  });
  return { status: str(r.status) as BankStatus, matchedProject: str(r.matchedProject) };
}

export async function commitBankImports(rowIds: string[]) {
  const r = await api<Raw>("/finance/bank-import-commits", { method: "POST", body: { rowIds } });
  return { committed: num(r.committedCount), receipts: num(r.receiptCount), expenses: num(r.expenseCount) };
}

export type BankAccount = {
  status: string;
  configured: boolean;
  alias: string;
  accountNumber: string;
  lastSyncedAt: string;
  inbound: number;
  outbound: number;
  failures: number;
};

export async function fetchBankAccount(): Promise<BankAccount> {
  const r = await api<Raw>("/finance/bank-accounts");
  const m = (r.thisMonth ?? {}) as Raw;
  return {
    status: str(r.connectionStatus) || "not_configured",
    configured: !!r.configured,
    alias: str(r.alias),
    accountNumber: str(r.accountNumber),
    lastSyncedAt: str(r.lastSyncedAt),
    inbound: num(m.inboundCount),
    outbound: num(m.outboundCount),
    failures: num(r.consecutiveFailures),
  };
}

export const CONNECTION_TEXT: Record<string, string> = {
  connected: "연결됨",
  configured: "설정 완료",
  provider_pending: "은행 연동 준비 중",
  not_configured: "계좌 설정 전",
};

export async function syncBank() {
  const r = await api<Raw>("/finance/bank-syncs", { method: "POST" });
  return { fetched: num(r.fetchedCount), imported: num(r.importedCount) };
}

// 입금을 연결할 수주 계약: 올해 · 작년 수금 내역의 프로젝트 이름 (최근 순)
export async function fetchLinkableProjects() {
  const y = new Date().getFullYear();
  const { rows } = await fetchReceipts(`${y - 1}-01-01`, `${y}-12-31`);
  return [...new Set([...rows].sort((a, b) => b.date.localeCompare(a.date)).map((r) => r.project).filter(Boolean))];
}
