// Native 조직도 (운영진이 정한 구조). 사람이 바뀌면 여기만 고치면 된다
export type Seat = { title: string; name: string };
export type MajorTeam = { major: string; lead: string; members: string[] };

export const ORG_CHART = {
  founder: { title: "Founder", name: "김준표" } as Seat,
  ops: {
    name: "Native Ops",
    leads: [
      { title: "Leader", name: "이시우" },
      { title: "OL", name: "안율" },
      { title: "Study Leader", name: "양지우" },
      { title: "IT", name: "조현" },
    ] as Seat[],
    majors: [
      { major: "DevOps", lead: "이채율", members: ["김민규"] },
      { major: "App", lead: "안율", members: ["이시우", "박지성", "옥물결", "김민준", "이수찬"] },
      { major: "Frontend", lead: "이은지", members: ["한승희", "김은율", "양지우", "김주영"] },
      { major: "Backend", lead: "조현", members: [] },
    ] as MajorTeam[],
  },
  lab: { name: "Native Lab", lead: { title: "Vice Leader", name: "박지성" } as Seat, members: ["이시우", "이채율", "양지우"] },
  fa: { title: "FA", name: "김민준" } as Seat,
};
