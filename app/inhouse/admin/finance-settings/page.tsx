"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/inhouse/AdminShell";
import EmptyState from "@/components/inhouse/EmptyState";
import { useToast } from "@/components/inhouse/ui";
import { ApiError } from "@/lib/api";
import { fetchFinanceSettings, saveFinanceSettings, type SettingsPool } from "@/lib/finance";
import { poolColor } from "@/lib/inhouse";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const digits = (v: string) => parseInt(v.replace(/[^\d]/g, ""), 10);

// 앱 "재무 설정"과 같다: 운영 비율 하나만 고르고 적립은 나머지(100 - 운영). 금액은 풀마다 고칠 수 있다
export default function FinanceSettingsPage() {
  const toast = useToast();
  const [loaded, setLoaded] = useState<SettingsPool[] | null>(null);
  const [pools, setPools] = useState<SettingsPool[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [moved, setMoved] = useState<number | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const apply = (next: SettingsPool[]) => {
    setLoaded(next);
    setPools(next);
    setAmounts(Object.fromEntries(next.map((p) => [p.id, String(p.amount)])));
  };

  useEffect(() => {
    fetchFinanceSettings()
      .then((r) => {
        apply(r.pools);
        setMoved(r.moved);
      })
      .catch((e) => setError({ status: e instanceof ApiError ? e.status : 0, message: e instanceof Error ? e.message : "재무 설정을 불러오지 못했어요." }));
  }, []);

  const operation = pools.find((p) => p.id === "operation")?.ratio ?? 0;
  const setOperation = (value: number) => {
    const v = Math.min(Math.max(Math.round(value), 0), 100);
    setPools((prev) => prev.map((p) => (p.id === "operation" ? { ...p, ratio: v } : p.id === "reserve" ? { ...p, ratio: 100 - v } : p)));
  };

  const edited = pools.map((p) => ({ ...p, amount: digits(amounts[p.id] ?? "") }));
  const valid = edited.every((p) => Number.isFinite(p.amount) && p.amount >= 0);
  const ratioTotal = pools.reduce((n, p) => n + p.ratio, 0);
  const changed = moved !== null || JSON.stringify(edited) !== JSON.stringify(loaded);
  const total = edited.reduce((n, p) => n + (Number.isFinite(p.amount) ? p.amount : 0), 0);
  const summary = pools.map((p) => `${p.label.replace("풀", "")} ${p.ratio}%`).join(" · ");

  const save = async () => {
    if (saving || !valid || !changed || ratioTotal !== 100) return;
    setSaving(true);
    try {
      apply(await saveFinanceSettings(edited));
      setMoved(null);
      toast.show("재무 설정을 저장했어요");
    } catch (e) {
      toast.show(e instanceof Error ? e.message : "저장하지 못했어요.", true);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => loaded && apply(loaded);

  if (error?.status === 403) {
    return (
      <AdminShell title="재무 설정">
        <EmptyState icon="🔒" title="재무 설정은 FA · Admin만 바꿀 수 있어요" description="필요하면 운영진에게 요청해 주세요." />
      </AdminShell>
    );
  }

  return (
    <AdminShell title="재무 설정" sub="들어온 돈은 아래 비율대로 운영풀과 적립풀에 자동으로 나눠 들어가요.">
      {error && (
        <div className="wd-banner danger" style={{ marginBottom: 18 }}>
          <span className="ico">!</span>
          <div>
            <b>{error.message}</b>
          </div>
        </div>
      )}
      {!loaded && !error ? (
        <p className="wd-t11 wd-faint" aria-busy="true">
          재무 설정을 불러오는 중이에요…
        </p>
      ) : loaded ? (
        <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
          {moved !== null && (
            <div className="wd-banner">
              <span className="ico">i</span>
              <div>
                <b>배당풀을 없애고 {won(moved)}을 운영풀로 옮겼어요. 저장하면 반영돼요.</b>
              </div>
            </div>
          )}

          <div className="wd-card">
            <div className="wd-between" style={{ marginBottom: 12 }}>
              <b>나누는 비율</b>
              <b style={{ color: poolColor("operation") }}>{summary}</b>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={operation}
              onChange={(e) => setOperation(Number(e.target.value))}
              aria-label="운영풀 비율"
              aria-valuetext={summary}
              style={{ width: "100%", accentColor: poolColor("operation") }}
            />
            <div className="wd-between wd-t9 wd-faint" style={{ marginTop: 6 }}>
              <span>운영 많이</span>
              <span>적립 많이</span>
            </div>
          </div>

          {pools.map((p) => (
            <div key={p.id} className="wd-card">
              <div className="wd-between" style={{ marginBottom: 6 }}>
                <b>
                  <i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: poolColor(p.id), marginRight: 8 }} />
                  {p.label}
                </b>
                <span className="wd-faint">{p.ratio}%</span>
              </div>
              {p.note && <p className="wd-t9 wd-faint" style={{ margin: "0 0 12px" }}>{p.note}</p>}
              <label className="wd-field">
                <span>지출 전 금액 (원)</span>
                <input
                  className="wd-input"
                  inputMode="numeric"
                  value={amounts[p.id] ?? ""}
                  onChange={(e) => setAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                />
              </label>
            </div>
          ))}

          <div className="wd-between">
            <span className="wd-t9 wd-faint">모든 풀 {won(total)}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="wd-btn line" disabled={!changed || saving} onClick={reset}>
                되돌리기
              </button>
              <button type="button" className="wd-btn" disabled={!changed || !valid || ratioTotal !== 100 || saving} onClick={save}>
                {saving ? "저장 중…" : "저장하기"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {toast.node}
    </AdminShell>
  );
}
