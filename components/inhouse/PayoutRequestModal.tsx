"use client";

import { useState } from "react";
import { fileSize, type Attachment } from "@/lib/api";
import { uploadFile, type Approval } from "@/lib/approvals";
import { won } from "@/lib/inhouse";
import { createPayout, type PayoutRequest } from "@/lib/payouts";
import { Modal } from "./ui";

const MAX_FILE = 10 * 1024 * 1024;
const errMsg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// 파일 올리기 (지급 요청 증빙 · 이체 확인증 · 문서 원본). single 이면 새 파일이 앞 파일을 대신한다
export function FilePicker({
  files,
  onChange,
  hint,
  accept = ".pdf,image/*",
  single = false,
  onBusy,
}: {
  files: Attachment[];
  onChange: (f: Attachment[]) => void;
  hint: string;
  accept?: string;
  single?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  return (
    <div className="wd-stack" style={{ gap: 8 }}>
      {files.map((f) => (
        <div className="wd-file" key={f.id}>
          <span className={`ext ${/\.(png|jpe?g)$/i.test(f.name) ? "img" : ""}`}>{f.name.split(".").pop()?.toUpperCase().slice(0, 4)}</span>
          <div>
            <b>{f.name}</b>
            <small>{fileSize(f.size)}</small>
          </div>
          <button type="button" className="end" style={{ border: 0, background: "none" }} aria-label={`${f.name} 삭제`} onClick={() => onChange(files.filter((x) => x.id !== f.id))}>
            ×
          </button>
        </div>
      ))}
      <label className="wd-drop" style={{ cursor: "pointer" }}>
        <b>{uploading ? `${uploading}개 올리는 중…` : "눌러서 파일 선택"}</b>
        {hint}
        <input
          type="file"
          multiple={!single}
          accept={accept}
          disabled={uploading > 0}
          style={{ display: "none" }}
          onChange={async (e) => {
            const picked = [...(e.target.files ?? [])];
            e.target.value = "";
            setError("");
            const tooBig = picked.filter((f) => f.size > MAX_FILE);
            if (tooBig.length) setError(`${tooBig.map((f) => f.name).join(", ")}: 10MB 이하만 올릴 수 있어요`);
            const ok = picked.filter((f) => f.size <= MAX_FILE);
            setUploading((n) => n + ok.length);
            onBusy?.(ok.length > 0);
            let next = files;
            for (const file of ok) {
              try {
                const up = await uploadFile(file);
                next = single ? [up] : [...next, up];
                onChange(next);
              } catch (err) {
                setError(`${file.name}: ${errMsg(err, "올리지 못했어요")}`);
              } finally {
                setUploading((n) => n - 1);
              }
            }
            onBusy?.(false);
          }}
        />
      </label>
      {error && <p className="wd-t9" style={{ margin: 0, color: "var(--t-red)" }}>{error}</p>}
    </div>
  );
}

// 지급 요청 양식: 승인된 비용 결재 내용을 미리 채워서 Founder 에게 보낸다
export default function PayoutRequestModal({ approval, onClose, onSent }: { approval: Approval; onClose: () => void; onSent: (p: PayoutRequest) => void }) {
  const [form, setForm] = useState({
    title: approval.title,
    amount: approval.amountValue ? String(approval.amountValue) : "",
    purpose: approval.reason,
    payee: approval.author,
    bankName: "",
    accountHolder: approval.author,
    accountNumber: "",
    dueDate: today(),
    memo: "",
  });
  // 결재에 붙은 견적서 · 영수증은 그대로 넘긴다
  const [files, setFiles] = useState<Attachment[]>(approval.files);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: k === "amount" ? v.replace(/[^\d]/g, "") : v }));
  const amount = Number(form.amount) || 0;
  const ready = form.title.trim() && amount > 0 && form.purpose.trim() && form.payee.trim() && form.bankName.trim() && form.accountHolder.trim() && form.accountNumber.trim() && form.dueDate;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setError("");
    try {
      const p = await createPayout({
        approvalId: approval.id,
        title: form.title.trim(),
        amount,
        purpose: form.purpose.trim(),
        payee: form.payee.trim(),
        bankName: form.bankName.trim(),
        accountHolder: form.accountHolder.trim(),
        accountNumber: form.accountNumber.trim(),
        dueDate: form.dueDate,
        memo: form.memo.trim(),
        files: files.map((f) => f.id),
      });
      onSent(p);
    } catch (e) {
      setError(errMsg(e, "지급 요청을 보내지 못했어요."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      eyebrow="PAYOUT REQUEST"
      title="Founder 지급 요청"
      sub="재정권한 분리제에 따라 자금 지급은 Founder가 해요. 보내면 Founder에게 알림이 가요."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wd-btn ghost" onClick={onClose}>
            나중에
          </button>
          <button type="button" className="wd-btn blue" disabled={!ready || busy} onClick={() => void submit()}>
            {busy ? "보내는 중…" : "지급 요청 보내기"}
          </button>
        </>
      }
    >
      <div className="wd-banner" style={{ marginBottom: 18 }}>
        <span className="ico">₩</span>
        <div>
          <b>승인된 결재 · {approval.title}</b>
          <p>
            {approval.author} · 승인 금액 {approval.amount || "-"}
          </p>
        </div>
      </div>
      <label className="wd-field">
        <span>지급 건명</span>
        <input className="wd-input" maxLength={200} value={form.title} onChange={(e) => set("title", e.target.value)} />
      </label>
      <div className="wd-grid g2">
        <label className="wd-field">
          <span>지급 금액</span>
          <input className="wd-input" inputMode="numeric" value={amount ? `${won.format(amount)}원` : ""} onChange={(e) => set("amount", e.target.value)} placeholder="0원" />
        </label>
        <label className="wd-field">
          <span>지급 희망일</span>
          <input className="wd-input" type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
        </label>
      </div>
      <label className="wd-field">
        <span>지급 목적</span>
        <textarea className="wd-input" style={{ minHeight: 80 }} maxLength={1000} value={form.purpose} onChange={(e) => set("purpose", e.target.value)} placeholder="어디에 쓰는 돈인지 적어주세요" />
      </label>
      <div className="wd-grid g2">
        <label className="wd-field">
          <span>지급 대상</span>
          <input className="wd-input" value={form.payee} onChange={(e) => set("payee", e.target.value)} placeholder="받는 사람 또는 업체" />
        </label>
        <label className="wd-field">
          <span>예금주</span>
          <input className="wd-input" value={form.accountHolder} onChange={(e) => set("accountHolder", e.target.value)} />
        </label>
      </div>
      <div className="wd-grid g2">
        <label className="wd-field">
          <span>은행</span>
          <input className="wd-input" value={form.bankName} onChange={(e) => set("bankName", e.target.value)} placeholder="예: 카카오뱅크" />
        </label>
        <label className="wd-field">
          <span>계좌번호</span>
          <input className="wd-input" inputMode="numeric" value={form.accountNumber} onChange={(e) => set("accountNumber", e.target.value)} placeholder="- 없이 입력" />
        </label>
      </div>
      <label className="wd-field">
        <span>
          Founder에게 전할 말 <em>선택</em>
        </span>
        <textarea className="wd-input" style={{ minHeight: 64 }} maxLength={500} value={form.memo} onChange={(e) => set("memo", e.target.value)} placeholder="급하게 필요한 이유, 나눠서 보내야 하는 경우 등" />
      </label>
      <div className="wd-field" style={{ marginBottom: 0 }}>
        <span>
          증빙 <em>견적서 · 영수증 · 최대 10MB</em>
        </span>
        <FilePicker files={files} onChange={setFiles} hint="PDF · JPG · PNG" />
      </div>
      {error && (
        <p className="wd-t10" role="alert" style={{ margin: "14px 0 0", color: "var(--t-red)" }}>
          {error}
        </p>
      )}
    </Modal>
  );
}
