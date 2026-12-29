export type PoolId = "operation" | "reserve" | "dividend";

export type Pool = {
  id: PoolId;
  label: string;
  amount: number;
  ratio: number;
  color: string;
  note: string;
};

export type Receipt = {
  client: string;
  project: string;
  amount: number;
  status: string;
  date: string;
};

export type InhouseData = {
  period: string;
  demo: boolean;
  summary: {
    // 지금 운영풀 잔액 (지출 전 금액 − 누적 지출). 서버 surplus 가 있으면 그 값
    available: number;
    monthlyRevenue: number;
    monthlyExpense: number;
    externalReceipts: number;
    reserveBalance: number;
    // 서버 원본 값: 지출 전 운영풀 − 누적 지출. 서버가 아직 안 주면 null (available · 운영풀 금액에 이미 반영)
    surplus: number | null;
  };
  pools: Pool[];
  flow: { month: string; income: number; expense: number }[];
  receipts: Receipt[];
  notices: { category: string; title: string; meta: string }[];
  member: { email: string; name: string };
};

export const won = new Intl.NumberFormat("ko-KR");

const poolColors: Record<string, string> = {
  operation: "#3182f6",
  reserve: "#7c5cff",
  dividend: "#ff8a3d",
};

export function poolColor(id: string) {
  return poolColors[id] ?? "#3182f6";
}

export const profileKey = (email: string) => `native-inhouse-profile:${email}`;
