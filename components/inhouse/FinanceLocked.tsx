"use client";

import WdPage from "./WdPage";
import EmptyState from "./EmptyState";

// 재정 화면은 FA · Admin 만
export default function FinanceLocked() {
  return (
    <WdPage active="finance">
      <div className="wd-wrap wd-pb" style={{ paddingTop: 80 }}>
        <EmptyState icon="🔒" title="재정은 FA · Admin · Founder만 볼 수 있어요" description="필요하면 운영진에게 요청해 주세요." actionLabel="홈으로" onAction={() => (window.location.href = "/inhouse")} />
      </div>
    </WdPage>
  );
}
