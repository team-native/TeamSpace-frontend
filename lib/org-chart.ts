// Native 조직도. 서버가 주는 JSON 모양 그대로 받아 화면용으로 바꾼다
// 서버 응답을 못 받으면 아래 FALLBACK(같은 모양)으로 그린다
import { api } from "./api";

export type Seat = { title: string; name: string };
export type MajorTeam = { major: string; lead: string; members: string[] };
export type Chart = {
  founder: Seat;
  ops: { name: string; leads: Seat[]; majors: MajorTeam[] };
  lab: { name: string; lead: Seat; members: string[] };
  fa: Seat;
};

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const names = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

// 서버 키 → 화면 글자
const LABEL: Record<string, string> = {
  NativeOps: "Native Ops",
  NativeLab: "Native Lab",
  OperationsLeader: "OL",
  StudyLeader: "Study Leader",
  ViceLeader: "Vice Leader",
  FrontEnd: "Frontend",
  BackEnd: "Backend",
};
const label = (k: string) => LABEL[k] ?? k;

export const FALLBACK = {
  Founder: "김준표",
  Native: {
    NativeOps: {
      members: [
        { role: "Leader", name: "이시우" },
        { role: "OperationsLeader", name: "안율" },
        { role: "StudyLeader", name: "양지우" },
        { role: "IT", name: "조현" },
      ],
      Study: {
        DevOps: { Leader: "이채율", members: ["김민규"] },
        App: { Leader: "안율", members: ["이시우", "박지성", "옥물결", "김민준", "이수찬"] },
        FrontEnd: { Leader: "이은지", members: ["한승희", "김은율", "양지우", "김주영"] },
        BackEnd: { Leader: "조현", members: [] },
      },
    },
    NativeLab: { ViceLeader: "박지성", members: ["이시우", "이채율", "양지우"] },
    FA: { Leader: "김민준", members: [] },
  },
};

export function toChart(raw: unknown): Chart | null {
  const r = obj(raw);
  const founder = str(r.Founder);
  const native = obj(r.Native);
  if (!founder || !Object.keys(native).length) return null;
  const ops = obj(native.NativeOps);
  const lab = obj(native.NativeLab);
  const fa = obj(native.FA);
  return {
    founder: { title: "Founder", name: founder },
    ops: {
      name: label("NativeOps"),
      leads: (Array.isArray(ops.members) ? ops.members : []).map((m) => ({ title: label(str(obj(m).role)), name: str(obj(m).name) })).filter((s) => s.name),
      majors: Object.entries(obj(ops.Study)).map(([k, v]) => ({ major: label(k), lead: str(obj(v).Leader), members: names(obj(v).members) })),
    },
    lab: { name: label("NativeLab"), lead: { title: label("ViceLeader"), name: str(lab.ViceLeader) }, members: names(lab.members) },
    fa: { title: "FA", name: str(fa.Leader) },
  };
}

export const FALLBACK_CHART = toChart(FALLBACK) as Chart;

// GET /organization/tree 응답(또는 그 안의 chart · orgChart · data)에서 위 모양을 찾는다
export async function fetchOrgChart(): Promise<Chart | null> {
  const r = obj(await api<unknown>("/organization/tree"));
  for (const c of [r, r.chart, r.orgChart, r.organizationChart, r.data]) {
    const chart = toChart(c);
    if (chart) return chart;
  }
  return null;
}
