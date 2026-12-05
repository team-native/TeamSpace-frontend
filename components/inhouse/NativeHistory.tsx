import { NATIVE_HISTORY } from "@/lib/history";
import { Eyebrow } from "./ui";

// 팀 소개 아래 Native 연혁. 월별로 묶어 최신이 위
export default function NativeHistory({ bare = false }: { bare?: boolean }) {
  const months = NATIVE_HISTORY.reduce<{ month: string; items: typeof NATIVE_HISTORY }[]>((acc, e) => {
    const month = e.date.slice(0, 7);
    const last = acc[acc.length - 1];
    if (last?.month === month) last.items.push(e);
    else acc.push({ month, items: [e] });
    return acc;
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
        <ol className={bare ? "wd-card" : undefined} style={{ margin: 0, ...(bare ? { padding: 32 } : {}), padding: 0, listStyle: "none", display: "grid", gap: 28 }}>
          {months.map((m) => (
            <li key={m.month} style={{ display: "grid", gridTemplateColumns: "minmax(72px, 96px) 1fr", gap: 16 }}>
              <b style={{ fontSize: 15, fontWeight: 700, color: "var(--t-ink)", letterSpacing: "-.02em" }}>{m.month}</b>
              <ul style={{ margin: 0, padding: "0 0 0 18px", listStyle: "none", display: "grid", gap: 12, borderLeft: "2px solid var(--t-line)" }}>
                {m.items.map((e) => (
                  <li key={e.date + e.text} style={{ position: "relative", minWidth: 0 }}>
                    <span aria-hidden style={{ position: "absolute", left: -24, top: 6, width: 10, height: 10, borderRadius: 99, background: "var(--t-cobalt)" }} />
                    <span className="wd-t9 wd-faint" style={{ display: "block", fontWeight: 600 }}>{e.date}</span>
                    <span className="wd-t11" style={{ display: "block", marginTop: 2, lineHeight: 1.6, color: "var(--t-text)" }}>{e.text}</span>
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
