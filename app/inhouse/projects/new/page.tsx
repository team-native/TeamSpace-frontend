"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import WdPage from "@/components/inhouse/WdPage";
import { Eyebrow, useToast } from "@/components/inhouse/ui";
import { createApproval } from "@/lib/approvals";
import { PROJECT_APPROVAL, PROJECT_TRACKS } from "@/lib/projects";

// 프로젝트 승인 요청: 결재로 올리고, 최종 승인되면 전체 프로젝트에 자동으로 올라간다
export default function NewProjectPage() {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({ track: PROJECT_TRACKS[0] as string, name: "", desc: "", period: "", members: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.desc.trim()) return setError("프로젝트 이름과 소개를 적어주세요.");
    setBusy(true);
    setError("");
    try {
      const { id } = await createApproval(
        {
          kind: PROJECT_APPROVAL,
          type: form.track,
          title: form.name.trim(),
          amount: 0,
          useDate: "",
          project: form.name.trim(),
          reason: [form.desc.trim(), form.members.trim() && `함께할 사람: ${form.members.trim()}`].filter(Boolean).join("\n\n"),
          files: [],
          staff: {},
          period: form.period.trim(),
        },
        false,
      );
      toast.show("승인 요청을 올렸어요. 최종 승인되면 프로젝트 목록에 올라가요.");
      router.push(`/inhouse/requests/${encodeURIComponent(id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "요청을 올리지 못했어요.");
      setBusy(false);
    }
  };

  return (
    <WdPage active="projects">
      <div className="wd-narrow wd-pb">
        <section className="wd-hero sm">
          <div>
            <Eyebrow>PROJECT</Eyebrow>
            <h1>프로젝트 승인 요청</h1>
            <p>결재로 올라가고, 최종 승인되면 전체 프로젝트에 자동으로 올라가요.</p>
          </div>
        </section>
        <form className="wd-card" style={{ padding: 28 }} onSubmit={submit}>
          <div className="wd-field">
            <span>구분</span>
            <div className="wd-seg">
              {PROJECT_TRACKS.map((t) => (
                <button type="button" key={t} className={form.track === t ? "on" : ""} onClick={() => setForm({ ...form, track: t })}>
                  {t === "Native" ? "Native 프로젝트" : "NativeLab 외주"}
                </button>
              ))}
            </div>
          </div>
          <label className="wd-field">
            <span>프로젝트 이름</span>
            <input className="wd-input" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: Book-on V2" />
          </label>
          <label className="wd-field">
            <span>소개</span>
            <textarea className="wd-input" required maxLength={2000} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} placeholder="무엇을 왜 만드는지, 목표와 범위를 적어주세요" />
          </label>
          <label className="wd-field">
            <span>
              기간 <em>선택</em>
            </span>
            <input className="wd-input" maxLength={100} value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder="예: 2026.12 ~ 2027.02" />
          </label>
          <label className="wd-field">
            <span>
              함께할 사람 <em>선택</em>
            </span>
            <input className="wd-input" maxLength={300} value={form.members} onChange={(e) => setForm({ ...form, members: e.target.value })} placeholder="예: 김민준(PM), 이수은(Backend)" />
          </label>
          {error && (
            <div className="wd-banner danger" role="alert" style={{ padding: "12px 14px", marginBottom: 12 }}>
              <span className="ico">!</span>
              <p style={{ margin: 0 }}>{error}</p>
            </div>
          )}
          <div className="wd-row" style={{ justifyContent: "flex-end" }}>
            <Link className="wd-btn ghost" href="/inhouse/projects">
              취소
            </Link>
            <button type="submit" className="wd-btn" disabled={busy}>
              {busy ? "올리는 중…" : "승인 요청 올리기"}
            </button>
          </div>
        </form>
      </div>
    </WdPage>
  );
}
