// 엑셀 · CSV 파일을 화면에 그릴 표로 바꾼다. 라이브러리가 커서 파일을 열 때만 불러온다
export type SheetCell = { text: string; num: boolean; colSpan?: number; rowSpan?: number };
// 병합된 칸에 가려진 자리는 null
export type SheetTable = { name: string; rows: (SheetCell | null)[][]; widths: number[]; cut: boolean };

const MAX_ROWS = 500;
const MAX_COLS = 60;

export const isSheet = (name: string) => /\.(xlsx|xls|csv)$/i.test(name);

// CSV 는 글자 정보가 없어서 UTF-8 로 읽고, 안 되면 한글 엑셀이 저장하는 EUC-KR(CP949)로 읽는다
function csvText(data: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return new TextDecoder("euc-kr").decode(data);
  }
}

export async function readSheets(blob: Blob, name: string): Promise<SheetTable[]> {
  const XLSX = await import("xlsx");
  const data = await blob.arrayBuffer();
  const book = /\.csv$/i.test(name) ? XLSX.read(csvText(data), { type: "string", raw: true }) : XLSX.read(data, { type: "array", cellStyles: true });
  return book.SheetNames.flatMap((sheetName, index) => {
    if (book.Workbook?.Sheets?.[index]?.Hidden) return [];
    const sheet = book.Sheets[sheetName];
    if (!sheet?.["!ref"]) return [{ name: sheetName, rows: [], widths: [], cut: false }];
    const range = XLSX.utils.decode_range(sheet["!ref"]);

    // 서식만 있는 빈 칸이 끝없이 이어지는 파일이 있어서, 값이 있는 마지막 칸까지만 그린다
    let lastRow = -1;
    let lastCol = -1;
    for (const key of Object.keys(sheet)) {
      if (key.startsWith("!") || !XLSX.utils.format_cell(sheet[key]).trim()) continue;
      const at = XLSX.utils.decode_cell(key);
      lastRow = Math.max(lastRow, at.r);
      lastCol = Math.max(lastCol, at.c);
    }
    const rowIds: number[] = [];
    for (let r = range.s.r; r <= lastRow && rowIds.length < MAX_ROWS; r++) if (!sheet["!rows"]?.[r]?.hidden) rowIds.push(r);
    const colIds: number[] = [];
    for (let c = range.s.c; c <= lastCol && colIds.length < MAX_COLS; c++) if (!sheet["!cols"]?.[c]?.hidden) colIds.push(c);

    const covered = new Set<string>();
    const spans = new Map<string, { colSpan: number; rowSpan: number }>();
    for (const m of sheet["!merges"] ?? []) {
      const rows = rowIds.filter((r) => r >= m.s.r && r <= m.e.r);
      const cols = colIds.filter((c) => c >= m.s.c && c <= m.e.c);
      if (!rows.length || !cols.length) continue;
      for (const r of rows) for (const c of cols) covered.add(`${r}:${c}`);
      covered.delete(`${rows[0]}:${cols[0]}`);
      spans.set(`${rows[0]}:${cols[0]}`, { colSpan: cols.length, rowSpan: rows.length });
      // 첫 줄이나 첫 칸이 숨겨져 있어도 값은 보이게
      const from = XLSX.utils.encode_cell(m.s);
      const to = XLSX.utils.encode_cell({ r: rows[0], c: cols[0] });
      if (from !== to && sheet[from]) sheet[to] = sheet[from];
    }

    const rows = rowIds.map((r) =>
      colIds.map((c): SheetCell | null => {
        const key = `${r}:${c}`;
        if (covered.has(key)) return null;
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        const text = cell ? XLSX.utils.format_cell(cell) : "";
        // CSV 는 모두 글자로 읽혀서 숫자 모양이면 오른쪽에 맞춘다
        return { text, num: cell?.t === "n" || /^-?[\d,]+(\.\d+)?%?$/.test(text), ...spans.get(key) };
      }),
    );
    return [
      {
        name: sheetName,
        rows,
        widths: colIds.map((c) => Math.min(Math.max(sheet["!cols"]?.[c]?.wpx ?? 90, 48), 360)),
        cut: rowIds.length === MAX_ROWS && lastRow > rowIds[rowIds.length - 1] || colIds.length === MAX_COLS && lastCol > colIds[colIds.length - 1],
      },
    ];
  });
}
