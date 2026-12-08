"use client";

import { ORG_CHART } from "@/lib/org-chart";
import type { OrgMember } from "@/lib/organization";
import { Av } from "./ui";

// 조직도: 사이트 카드 스타일로 Founder · Native Ops(리드 · 전공리더) · Native Lab · FA 를 차례로
export default function OrgChart({ people, onOpen }: { people: OrgMember[]; onOpen: (m: OrgMember) => void }) {
  const find = (name: string) => people.find((p) => p.name === name);
  const click = (name: string) => {
    const m = find(name);
    if (m) onOpen(m);
  };

  // 역할이 있는 사람: 큰 아바타 + 역할 + 이름 카드
  const Seat = ({ title, name, note }: { title: string; name: string; note?: string }) => (
    <button type="button" className="oc-seat" onClick={() => click(name)}>
      <Av name={name} memberId={find(name)?.id} size="lg" />
      <small>{title}</small>
      <b>{name}</b>
      {note && <span>{note}</span>}
    </button>
  );

  // 구성원 한 줄
  const Row = ({ name }: { name: string }) => (
    <button type="button" className="oc-row" onClick={() => click(name)}>
      <Av name={name} memberId={find(name)?.id} size="sm" />
      <span>{name}</span>
    </button>
  );

  const { founder, ops, lab, fa } = ORG_CHART;
  const opsCount = new Set([...ops.leads.map((s) => s.name), ...ops.majors.flatMap((t) => [t.lead, ...t.members])]).size;

  return (
    <div className="oc">
      <button type="button" className="oc-founder" onClick={() => click(founder.name)}>
        <Av name={founder.name} memberId={find(founder.name)?.id} size="xl" />
        <div>
          <small>{founder.title}</small>
          <b>{founder.name}</b>
          <span>Native를 만들고 이끌어요</span>
        </div>
      </button>

      <section className="oc-sec">
        <div className="oc-head">
          <h3>Native Ops</h3>
          <span>{opsCount}명 · 팀 운영과 전공 스터디</span>
        </div>
        <div className="oc-seats">
          {ops.leads.map((s) => (
            <Seat key={s.title} title={s.title} name={s.name} />
          ))}
        </div>

        <div className="oc-head sub">
          <h4>전공리더</h4>
          <span>전공별 리드와 함께 공부하는 사람들</span>
        </div>
        <div className="oc-majors">
          {ops.majors.map((t) => (
            <article key={t.major} className="oc-major">
              <div className="oc-major-top">
                <b>{t.major}</b>
                <span>{t.members.length + 1}명</span>
              </div>
              <button type="button" className="oc-row lead" onClick={() => click(t.lead)}>
                <Av name={t.lead} memberId={find(t.lead)?.id} size="sm" />
                <span>{t.lead}</span>
                <em>리드</em>
              </button>
              {t.members.map((n) => (
                <Row key={n} name={n} />
              ))}
            </article>
          ))}
        </div>
      </section>

      <div className="oc-pair">
        <section className="oc-sec">
          <div className="oc-head">
            <h3>Native Lab</h3>
            <span>{lab.members.length + 1}명 · 외주와 실험 프로젝트</span>
          </div>
          <div className="oc-lab">
            <Seat title={lab.lead.title} name={lab.lead.name} />
            <div className="oc-list">
              {lab.members.map((n) => (
                <Row key={n} name={n} />
              ))}
            </div>
          </div>
        </section>
        <section className="oc-sec">
          <div className="oc-head">
            <h3>FA</h3>
            <span>재정 관리</span>
          </div>
          <Seat title={fa.title} name={fa.name} />
        </section>
      </div>
    </div>
  );
}
