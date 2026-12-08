"use client";

import { useEffect, useRef } from "react";
import { NATIVE_HISTORY } from "@/lib/history";
import { Eyebrow } from "./ui";

// "2026.03.03–06" → "3–6일" (달은 왼쪽에 이미 있다)
const day = (date: string) => `${date.slice(8).split("–").map((d) => Number(d)).join("–")}일`;

// Native 연혁. 처음(2026.03) → 지금 순서로 세로로 내려가며, 스크롤할 때마다 달마다 올라오고 선이 채워진다
export default function NativeHistory({ bare = false }: { bare?: boolean }) {
  const months = [...NATIVE_HISTORY].reverse().reduce<{ month: string; items: typeof NATIVE_HISTORY }[]>((acc, e) => {
    const month = e.date.slice(0, 7);
    const last = acc[acc.length - 1];
    if (last?.month === month) last.items.push(e);
    else acc.push({ month, items: [e] });
    return acc;
  }, []);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const blocks = Array.from(el.querySelectorAll<HTMLElement>(".hv-month"));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -15% 0px", threshold: 0.15 },
    );
    blocks.forEach((b) => io.observe(b));

    // 세로선: 화면 가운데까지 내려온 만큼 채운다
    let raf = 0;
    const fill = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.6 - r.top) / Math.max(1, r.height)));
      el.style.setProperty("--hv-fill", String(p));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(fill);
    };
    fill();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
        <ol ref={list} className="hv">
          {months.map((m, i) => (
            <li key={m.month} className="hv-month">
              <h3>
                {Number(m.month.slice(5))}
                <em>월</em>
                {(i === 0 || months[i - 1].month.slice(0, 4) !== m.month.slice(0, 4)) && <small>{m.month.slice(0, 4)}</small>}
              </h3>
              <ul>
                {m.items.map((e, j) => (
                  <li key={e.date + e.text} style={{ ["--d" as string]: `${120 + j * 90}ms` }}>
                    <span>{day(e.date)}</span>
                    <p>{e.text}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
