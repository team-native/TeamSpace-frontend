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
        <ol className={bare ? "wd-card nh-list" : "nh-list"}>
          {months.map((m) => (
            <li key={m.month} className="nh-month">
              <b className="nh-month-label">{m.month.replace("-", ".")}</b>
              <ul className="nh-items">
                {m.items.map((e) => (
                  <li key={e.date + e.text} className="nh-item">
                    <span aria-hidden className="nh-dot" />
                    <span className="nh-date">{e.date}</span>
                    <p className="nh-text">{e.text}</p>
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
