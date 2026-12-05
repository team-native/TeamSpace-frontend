"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import WdPage from "@/components/inhouse/WdPage";
import EmptyState from "@/components/inhouse/EmptyState";
import { Eyebrow } from "@/components/inhouse/ui";
import { fetchProjects, type Project } from "@/lib/projects";

const FILTERS = ["전체", "모집 중", "진행 중", "완료"] as const;
type Filter = (typeof FILTERS)[number];

// 전체 프로젝트: Native 소개 + 서버에 올라온(승인된) 프로젝트 전부
export default function ProjectsPage() {
  const [list, setList] = useState<Project[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("전체");
  const [query, setQuery] = useState("");
  const req = useRef(0);

  const load = useCallback(async () => {
    const id = ++req.current;
    setError("");
    try {
      const items = await fetchProjects();
      if (id === req.current) setList(items);
    } catch (e) {
      if (id === req.current) setError(e instanceof Error ? e.message : "프로젝트를 불러오지 못했어요.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (list ?? []).filter((p) => {
      if (filter === "모집 중" && p.openings.length === 0) return false;
      if (filter === "진행 중" && /완료|종료/.test(p.status)) return false;
      if (filter === "완료" && !/완료|종료/.test(p.status)) return false;
      return !q || `${p.name} ${p.desc} ${p.pm}`.toLowerCase().includes(q);
    });
  }, [list, filter, query]);

  const recruiting = (list ?? []).filter((p) => p.openings.length > 0).length;

  return (
    <WdPage active="projects">
      <div className="wd-wrap wd-pb">
        <section className="wd-hero sm">
          <div>
            <Eyebrow>PROJECTS</Eyebrow>
            <h1>Native 프로젝트</h1>
            <p>
              Native는 각 플랫폼에 최적화된 자연스러운 경험을 디자인하고 구현하는 개발팀이에요.
              <br />
              전공동아리 메인 프로젝트부터 NativeLab 외주까지, 승인된 프로젝트가 모두 여기에 올라와요.
            </p>
          </div>
          <Link className="wd-btn" href="/inhouse/projects/new">
            프로젝트 승인 요청
          </Link>
        </section>

        {list && (
          <div className="pj-stats">
            <div>
              <small>전체 프로젝트</small>
              <b>{list.length}</b>
            </div>
            <div>
              <small>모집 중</small>
              <b>{recruiting}</b>
            </div>
            <div>
              <small>참여 인원</small>
              <b>{new Set(list.flatMap((p) => p.members.map((m) => m.key))).size}</b>
            </div>
          </div>
        )}

        <div className="wd-between" style={{ margin: "28px 0 16px", gap: 12, flexWrap: "wrap" }}>
          <div className="wd-chips">
            {FILTERS.map((f) => (
              <button type="button" key={f} className={`wd-chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>
                {f}
              </button>
            ))}
          </div>
          <label className="wd-search" style={{ width: 240, height: 38 }}>
            <i aria-hidden="true">
              <Search size={15} strokeWidth={1.8} />
            </i>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="프로젝트 · PM 검색" />
          </label>
        </div>

        {error ? (
          <EmptyState icon="!" title="프로젝트를 불러오지 못했어요" description={error} actionLabel="다시 시도" onAction={() => void load()} />
        ) : !list ? (
          <p className="wd-t11 wd-faint" aria-busy="true">
            프로젝트를 불러오는 중이에요…
          </p>
        ) : shown.length === 0 ? (
          <EmptyState icon="◎" title={list.length ? "조건에 맞는 프로젝트가 없어요" : "아직 올라온 프로젝트가 없어요"} description={list.length ? "다른 조건으로 찾아보세요." : "결재에서 프로젝트 승인을 받으면 여기에 올라와요."} />
        ) : (
          <div className="pj-grid">
            {shown.map((p) => (
              <Link key={p.id} href={`/inhouse/my/projects/${encodeURIComponent(p.id)}`} className="pj-card">
                <div className="wd-between">
                  <span className={`wd-av ${p.tone}`}>{p.name.slice(0, 1)}</span>
                  <span className="wd-row" style={{ gap: 6 }}>
                    {p.openings.length > 0 && <span className="wd-badge blue">모집 {p.openings.reduce((n, o) => n + o.headcount, 0)}자리</span>}
                    <span className="wd-badge">{p.status}</span>
                  </span>
                </div>
                <b>{p.name}</b>
                <p>{p.desc || "소개가 아직 없어요."}</p>
                <div className="pj-meta">
                  <span>{p.pm ? `PM ${p.pm}` : "PM 미정"}</span>
                  <span>{p.members.length}명 참여</span>
                </div>
                <div className="wd-bar">
                  <i style={{ width: `${p.progress}%` }} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </WdPage>
  );
}
