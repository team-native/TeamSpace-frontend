"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NATIVE_HISTORY } from "@/lib/history";
import { Eyebrow } from "./ui";

// Native 연혁 슬라이드. 한 장에 한 달, 처음(2026.03) → 지금. 화살표 · 점 · 스와이프 · 키보드로 넘긴다
export default function NativeHistory({ bare = false }: { bare?: boolean }) {
  const months = [...NATIVE_HISTORY].reverse().reduce<{ month: string; items: typeof NATIVE_HISTORY }[]>((acc, e) => {
    const month = e.date.slice(0, 7);
    const last = acc[acc.length - 1];
    if (last?.month === month) last.items.push(e);
    else acc.push({ month, items: [e] });
    return acc;
  }, []);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(months.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  // 가장 긴 달에 맞춰 늘어나지 않게, 지금 보고 있는 슬라이드 높이로 맞춘다
  useEffect(() => {
    const el = track.current;
    const fit = () => {
      const slide = el?.children[index] as HTMLElement | undefined;
      if (el && slide) el.style.height = `${slide.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [index]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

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
        <div className="hs" aria-roledescription="carousel">
          <div
            ref={track}
            className="hs-track"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") (e.preventDefault(), go(index + 1));
              if (e.key === "ArrowLeft") (e.preventDefault(), go(index - 1));
            }}
          >
            {months.map((m, i) => (
              <article key={m.month} className="hs-slide" aria-roledescription="slide" aria-label={`${i + 1} / ${months.length}`}>
                <div className="hs-head">
                  <span className="hs-step">
                    {String(i + 1).padStart(2, "0")} <em>/ {String(months.length).padStart(2, "0")}</em>
                  </span>
                  <h3>{m.month}</h3>
                </div>
                <ul className="hs-items">
                  {m.items.map((e) => (
                    <li key={e.date + e.text}>
                      <span>{e.date}</span>
                      <p>{e.text}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="hs-bar">
            <div className="hs-dots" role="tablist" aria-label="연혁 달 선택">
              {months.map((m, i) => (
                <button key={m.month} type="button" role="tab" aria-selected={i === index} aria-label={m.month} className={i === index ? "on" : ""} onClick={() => go(i)}>
                  <span>{m.month.slice(2)}</span>
                </button>
              ))}
            </div>
            <div className="hs-arrows">
              <button type="button" aria-label="이전" disabled={index === 0} onClick={() => go(index - 1)}>
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" aria-label="다음" disabled={index === months.length - 1} onClick={() => go(index + 1)}>
                <ChevronRight aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
