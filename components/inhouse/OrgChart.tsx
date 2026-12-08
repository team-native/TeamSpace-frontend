"use client";

import { useEffect, useRef, useState } from "react";
import { FALLBACK_CHART, fetchOrgChart, type Chart } from "@/lib/org-chart";
import type { OrgMember } from "@/lib/organization";
import { Av } from "./ui";

// 조직도: Founder → Native Ops · Native Lab · FA → 리드 → 전공리더. 캡슐 노드를 선으로 잇는 트리
type Node = { key: string; title: string; name?: string; group?: boolean; members?: string[]; children?: Node[] };

function buildTree({ founder, ops, lab, fa }: Chart): Node {
  const majors: Node[] = ops.majors.map((t) => ({ key: `m-${t.major}`, title: t.major, name: t.lead, members: t.members }));
  return {
    key: "founder",
    title: founder.title,
    name: founder.name,
    children: [
      {
        key: "ops",
        title: ops.name,
        group: true,
        children: ops.leads.map((s) => ({ key: `ops-${s.title}`, title: s.title, name: s.name, children: s.title === "Study Leader" ? majors : undefined })),
      },
      { key: "lab", title: lab.name, group: true, children: [{ key: "lab-lead", title: lab.lead.title, name: lab.lead.name, members: lab.members }] },
      ...(fa.name ? [{ key: "fa", title: fa.title, name: fa.name }] : []),
    ],
  };
}

export default function OrgChart({ people, onOpen }: { people: OrgMember[]; onOpen: (m: OrgMember) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  // 서버 조직도(JSON)를 받으면 그걸로, 못 받으면 같은 모양의 기본값으로
  const [chart, setChart] = useState<Chart>(FALLBACK_CHART);
  useEffect(() => {
    fetchOrgChart()
      .then((c) => c && setChart(c))
      .catch(() => {});
  }, []);
  // 화면이 좁으면 가운데(Founder)부터 보이게
  useEffect(() => {
    const el = wrap.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const find = (name: string) => people.find((p) => p.name === name);
  const click = (name?: string) => {
    const m = name ? find(name) : undefined;
    if (m) onOpen(m);
  };

  const Item = ({ node }: { node: Node }) => (
    <li>
      {node.group ? (
        <div className="ot-node group">
          <span className="ot-mark">{node.title.replace("Native ", "")}</span>
          <b>{node.title}</b>
        </div>
      ) : (
        <div className="ot-node">
          <button type="button" className="ot-av" onClick={() => click(node.name)} aria-label={`${node.name} 상세`}>
            <Av name={node.name ?? ""} memberId={node.name ? find(node.name)?.id : undefined} size="lg" />
          </button>
          <small>{node.title}</small>
          <button type="button" className="ot-name" onClick={() => click(node.name)}>
            {node.name}
          </button>
          {!!node.members?.length && (
            <ul className="ot-members">
              {node.members.map((n) => (
                <li key={n}>
                  <button type="button" onClick={() => click(n)}>
                    {n}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!!node.children?.length && (
        <ul>
          {node.children.map((c) => (
            <Item key={c.key} node={c} />
          ))}
        </ul>
      )}
    </li>
  );

  return (
    <div className="ot-wrap" ref={wrap}>
      <p className="ot-hint">옆으로 밀어서 전체를 볼 수 있어요</p>
      <div className="ot">
        <ul>
          <Item node={buildTree(chart)} />
        </ul>
      </div>
    </div>
  );
}
