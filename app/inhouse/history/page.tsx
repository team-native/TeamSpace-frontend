"use client";

import WdPage from "@/components/inhouse/WdPage";
import NativeHistory from "@/components/inhouse/NativeHistory";
import { Eyebrow } from "@/components/inhouse/ui";

export default function HistoryPage() {
  return (
    <WdPage active="history">
      <div className="wd-wrap">
        <section className="wd-hero sm">
          <div>
            <Eyebrow>HISTORY</Eyebrow>
            <h1>Native 연혁</h1>
            <p>2026년 3월 9명으로 시작해 지금까지, Native가 걸어온 길이에요.</p>
          </div>
        </section>
      </div>
      <NativeHistory bare />
    </WdPage>
  );
}
