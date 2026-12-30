"use client";

import { useEffect } from "react";

// 세그먼트(.wd-seg)와 탭(.wd-tabs)에서 선택 표시가 눌린 버튼으로 미끄러져 가게 한다.
// 버튼 폭이 제각각이라 CSS 만으로는 위치를 못 잡아서, 선택된 버튼의 위치와 크기를 변수로 넘기고 그리기는 CSS(:before)가 한다
const SEL = ".wd-scope .wd-seg, .wd-scope .wd-tabs";

function place(el: HTMLElement) {
  const on = el.querySelector<HTMLElement>(":scope > :is(button, a).on");
  if (!on) {
    if (el.classList.contains("glide-on")) el.classList.remove("glide-on", "glide-ready");
    return;
  }
  el.style.setProperty("--gx", `${on.offsetLeft}px`);
  el.style.setProperty("--gy", `${on.offsetTop}px`);
  el.style.setProperty("--gw", `${on.offsetWidth}px`);
  el.style.setProperty("--gh", `${on.offsetHeight}px`);
  if (!el.classList.contains("glide-on")) {
    el.classList.add("glide-on");
    // 처음 자리 잡을 때는 움직이지 않고, 그다음부터 미끄러진다
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("glide-ready")));
  }
}

export default function SegGlide() {
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const ro = new ResizeObserver((entries) => entries.forEach((e) => place(e.target as HTMLElement)));
    const scan = () =>
      document.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
        if (!seen.has(el)) {
          seen.add(el);
          ro.observe(el);
        }
        place(el);
      });
    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    scan();
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      ro.disconnect();
    };
  }, []);
  return null;
}
