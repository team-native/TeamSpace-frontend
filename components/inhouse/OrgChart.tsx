"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FALLBACK_CHART, fetchOrgChart, type Chart } from "@/lib/org-chart";
import type { OrgMember } from "@/lib/organization";
import { Av } from "./ui";

// 조직도: Founder → Native → 부서(Native Ops · Native Lab · FA) → 리드 → 전공리더(구성원은 세로 목록)
type Tone = "ink" | "ops" | "lab" | "fa";
type Node =
  | { kind: "person"; key: string; title: string; name: string; tone: Tone; members?: string[]; children?: Node[]; big?: boolean }
  | { kind: "company"; key: string; children: Node[] }
  | { kind: "dept"; key: string; title: string; count: number; tone: Tone; children: Node[] };

const uniq = (xs: string[]) => new Set(xs.filter(Boolean)).size;

function buildTree({ founder, ops, lab, fa }: Chart): Node {
  const majors: Node[] = ops.majors.map((t) => ({ kind: "person", key: `m-${t.major}`, title: `${t.major} 리드`, name: t.lead, tone: "ops", members: t.members }));
  const depts: Node[] = [
    {
      kind: "dept",
      key: "ops",
      title: ops.name,
      tone: "ops",
      count: uniq([...ops.leads.map((s) => s.name), ...ops.majors.flatMap((t) => [t.lead, ...t.members])]),
      children: ops.leads.map((s) => ({ kind: "person", key: `ops-${s.title}`, title: s.title, name: s.name, tone: "ops", children: s.title === "Study Leader" ? majors : undefined })),
    },
    {
      kind: "dept",
      key: "lab",
      title: lab.name,
      tone: "lab",
      count: uniq([lab.lead.name, ...lab.members]),
      children: [{ kind: "person", key: "lab-lead", title: lab.lead.title, name: lab.lead.name, tone: "lab", members: lab.members }],
    },
  ];
  if (fa.name) depts.push({ kind: "dept", key: "fa", title: "FA", tone: "fa", count: 1, children: [{ kind: "person", key: "fa-lead", title: "Leader", name: fa.name, tone: "fa" }] });
  return { kind: "person", key: "founder", title: founder.title, name: founder.name, tone: "ink", big: true, children: [{ kind: "company", key: "native", children: depts }] };
}

export default function OrgChart({ people, onOpen }: { people: OrgMember[]; onOpen: (m: OrgMember) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [chart, setChart] = useState<Chart>(FALLBACK_CHART);
  const [zoom, setZoom] = useState(1);

  // 서버 조직도(JSON)를 받으면 그걸로, 못 받으면 같은 모양의 기본값으로
  useEffect(() => {
    fetchOrgChart()
      .then((c) => c && setChart(c))
      .catch(() => {});
  }, []);

  // 한 화면에 들어오게 줄이고, 너무 작아지면(모바일) 원래 크기로 두고 옆으로 밀어 보게
  useLayoutEffect(() => {
    const fit = () => {
      const w = wrap.current, el = inner.current;
      if (!w || !el) return;
      const avail = w.clientWidth - 48;
      const natural = el.scrollWidth;
      const z = Math.min(1, avail / natural);
      setZoom(z >= 0.72 ? z : 1);
      if (z < 0.72) w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [chart]);

  const find = (name: string) => people.find((p) => p.name === name);
  const open = (name: string) => {
    const m = find(name);
    if (m) onOpen(m);
  };

  const Card = ({ n }: { n: Extract<Node, { kind: "person" }> }) => (
    <button type="button" className={`oc-card ${n.tone} ${n.big ? "big" : ""}`} onClick={() => open(n.name)}>
      <Av name={n.name} memberId={find(n.name)?.id} size={n.big ? "" : "sm"} />
      <span>
        <b>{n.name}</b>
        <small>{n.title}</small>
      </span>
    </button>
  );

  const Item = ({ node }: { node: Node }) => (
    <li>
      {node.kind === "company" ? (
        <div className="oc-company">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/native-logo.png" alt="" />
          <b>Native</b>
        </div>
      ) : node.kind === "dept" ? (
        <div className={`oc-dept ${node.tone}`}>
          <b>{node.title}</b>
          <small>{node.count}명</small>
        </div>
      ) : (
        <div className="oc-person">
          <Card n={node} />
          {!!node.members?.length && (
            <ul className="oc-stack">
              {node.members.map((name) => (
                <li key={name}>
                  <button type="button" onClick={() => open(name)}>
                    <Av name={name} memberId={find(name)?.id} size="sm" />
                    <span>{name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {"children" in node && !!node.children?.length && (
        <ul>
          {node.children.map((c) => (
            <Item key={c.key} node={c} />
          ))}
        </ul>
      )}
    </li>
  );

  return (
    <div className="oc-wrap" ref={wrap}>
      <div className="oc-legend">
        <span className="ops">Native Ops</span>
        <span className="lab">Native Lab</span>
        <span className="fa">FA</span>
      </div>
      <div className="oc-tree" ref={inner} style={{ zoom }}>
        <ul>
          <Item node={buildTree(chart)} />
        </ul>
      </div>
    </div>
  );
}
