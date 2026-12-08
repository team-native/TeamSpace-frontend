"use client";

import { ORG_CHART, type Seat } from "@/lib/org-chart";
import type { OrgMember } from "@/lib/organization";
import { Av } from "./ui";

// 조직도: Founder → Native → Native Ops(+전공리더) · Native Lab · FA
export default function OrgChart({ people, onOpen }: { people: OrgMember[]; onOpen: (m: OrgMember) => void }) {
  const find = (name: string) => people.find((p) => p.name === name);

  const Person = ({ seat, big = false }: { seat: Seat; big?: boolean }) => {
    const m = find(seat.name);
    return (
      <button type="button" className={`oc-seat ${big ? "big" : ""}`} disabled={!m} onClick={() => m && onOpen(m)}>
        <Av name={seat.name} memberId={m?.id} size={big ? "" : "sm"} />
        <span>
          <small>{seat.title}</small>
          <b>{seat.name}</b>
        </span>
      </button>
    );
  };

  const Name = ({ name }: { name: string }) => {
    const m = find(name);
    return (
      <button type="button" className="oc-name" disabled={!m} onClick={() => m && onOpen(m)}>
        {name}
      </button>
    );
  };

  const { founder, ops, lab, fa } = ORG_CHART;
  return (
    <div className="oc">
      <div className="oc-top">
        <Person seat={founder} big />
        <i className="oc-v" />
        <div className="oc-root">Native</div>
        <i className="oc-v" />
      </div>

      <div className="oc-branches">
        <section className="oc-box oc-ops">
          <h3>{ops.name}</h3>
          <div className="oc-seats">
            {ops.leads.map((s) => (
              <Person key={s.title} seat={s} />
            ))}
          </div>
          <i className="oc-v short" />
          <div className="oc-sub">
            <h4>전공리더</h4>
            <div className="oc-majors">
              {ops.majors.map((t) => (
                <div key={t.major} className="oc-major">
                  <Person seat={{ title: t.major, name: t.lead }} />
                  {t.members.length > 0 && (
                    <div className="oc-names">
                      {t.members.map((n) => (
                        <Name key={n} name={n} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="oc-box oc-lab">
          <h3>{lab.name}</h3>
          <div className="oc-seats">
            <Person seat={lab.lead} />
          </div>
          <div className="oc-names row">
            {lab.members.map((n) => (
              <Name key={n} name={n} />
            ))}
          </div>
        </section>

        <section className="oc-box oc-fa">
          <h3>FA</h3>
          <div className="oc-seats">
            <Person seat={fa} />
          </div>
        </section>
      </div>
    </div>
  );
}
