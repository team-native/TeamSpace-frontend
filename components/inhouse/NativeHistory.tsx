"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NATIVE_HISTORY } from "@/lib/history";
import { Eyebrow } from "./ui";

// Native 연혁 가로 타임라인. 처음(왼쪽) → 최근(오른쪽), 달이 바뀌는 첫 항목에만 월 표시
export default function NativeHistory({ bare = false }: { bare?: boolean }) {
  const items = [...NATIVE_HISTORY].reverse();
  const rail = useRef<HTMLOListElement>(null);
  const move = (d: number) => rail.current?.scrollBy({ left: d * 480, behavior: "smooth" });

  return (
    <section className={bare ? "wd-scope" : "wd-scope np-team-finder"} aria-labelledby={bare ? undefined : "native-history-title"} aria-label={bare ? "Native 연혁" : undefined}>
      <div className="wd-wrap" style={{ paddingBottom: 90 }}>
        {!bare && (
          <div className="wd-sec-title">
            <div>
              <Eyebrow>HISTORY</Eyebrow>
              <h2 id="native-history-title">Native가 걸어온 길</h2>
            </div>
          </div>
        )}
        <div className={bare ? "wd-card nh-h-wrap" : "nh-h-wrap"}>
          <div className="nh-h-nav">
            <span>처음부터 지금까지, 옆으로 넘겨 보세요</span>
            <div>
              <button type="button" aria-label="이전" onClick={() => move(-1)}>
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" aria-label="다음" onClick={() => move(1)}>
                <ChevronRight aria-hidden />
              </button>
            </div>
          </div>
          <ol ref={rail} className="nh-h" tabIndex={0} aria-label="연혁 (가로로 넘겨 보기)">
            {items.map((e, i) => {
              const month = e.date.slice(0, 7);
              const first = i === 0 || items[i - 1].date.slice(0, 7) !== month;
              return (
                <li key={e.date + e.text} className="nh-h-item">
                  <span className="nh-h-month">{first ? month : ""}</span>
                  <span aria-hidden className="nh-h-dot" />
                  <span className="nh-h-date">{e.date}</span>
                  <p className="nh-h-text">{e.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
