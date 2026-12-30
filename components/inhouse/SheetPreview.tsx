"use client";

import { useEffect, useState } from "react";
import { fetchUploadBlob, type Attachment } from "@/lib/api";
import { readSheets, type SheetTable } from "@/lib/sheet";

// 엑셀 · CSV 를 내려받지 않고 화면에서 표로 보여 준다. 시트가 여러 개면 위에서 고른다
export default function SheetPreview({ file }: { file: Attachment }) {
  const [sheets, setSheets] = useState<SheetTable[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [on, setOn] = useState(0);

  useEffect(() => {
    let live = true;
    setSheets(null);
    setFailed(false);
    setOn(0);
    fetchUploadBlob(file.id)
      .then((blob) => readSheets(blob, file.name))
      .then((s) => live && setSheets(s))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [file.id, file.name]);

  if (failed) return <p className="wd-t10 wd-faint" role="alert">표를 불러오지 못했어요. 아래에서 파일을 내려받아 확인해 주세요.</p>;
  if (!sheets) return <p className="wd-t10 wd-faint" aria-busy="true">표를 불러오는 중이에요…</p>;
  const sheet = sheets[on];
  return (
    <div className="wd-sheet">
      {sheets.length > 1 && (
        <div className="wd-sheet-tabs" role="tablist" aria-label="시트">
          {sheets.map((s, i) => (
            <button type="button" role="tab" key={s.name} aria-selected={i === on} onClick={() => setOn(i)}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      {sheet?.rows.length ? (
        <div className="wd-sheet-scroll" tabIndex={0} role="region" aria-label={`${file.name} ${sheet.name}`}>
          <table style={{ width: sheet.widths.reduce((a, b) => a + b, 0) }}>
            <colgroup>
              {sheet.widths.map((w, i) => (
                <col key={i} style={{ width: w }} />
              ))}
            </colgroup>
            <tbody>
              {sheet.rows.map((row, r) => (
                <tr key={r}>
                  {row.map(
                    (cell, c) =>
                      cell && (
                        <td key={c} className={cell.num ? "num" : undefined} colSpan={cell.colSpan} rowSpan={cell.rowSpan}>
                          {cell.text}
                        </td>
                      ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wd-t10 wd-faint">내용이 없는 시트예요.</p>
      )}
      {sheet?.cut && <p className="wd-t9 wd-faint">표가 커서 앞부분만 보여요. 전체는 파일을 내려받아 확인해 주세요.</p>}
    </div>
  );
}
