"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CompetitionTabs from "@/components/CompetitionTabs";
import MatchesSectionList from "@/components/MatchesSectionList";
import StandingsTable from "@/components/StandingsTable";
import { Competition, MatchItem, StandingRow, TRACKED_COMPETITIONS, getCurrentSeasonLabel } from "@/lib/football-data";

type ApiResponse = {
  competition: Competition;
  matches: MatchItem[];
  standings: StandingRow[];
  isMockData?: boolean;
  warning?: string;
  error?: string;
};

export default function HomePage() {
  const PAGE_SIZE = 10;
  const seasonLabel = getCurrentSeasonLabel();
  const [selected, setSelected] = useState("PL");
  const [subTab, setSubTab] = useState<"matches" | "standings">("matches");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const scrollTickingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function loadCompetition() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/competitions/${selected}`, { cache: "no-store" });
        const json = (await res.json()) as ApiResponse;
        if (!res.ok) {
          throw new Error(json.error ?? "请求失败");
        }
        if (!cancelled) {
          setData(json);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "加载失败");
          setData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCompetition();
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const sortedMatches = useMemo(() => {
    if (!data) return [];
    // 正序：时间越早越靠前
    return [...data.matches].sort((a, b) => new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime());
  }, [data]);

  const visibleMatches = useMemo(() => {
    if (!sortedMatches.length) return [];
    return sortedMatches.slice(range.start, range.end);
  }, [range.end, range.start, sortedMatches]);

  // 初始化：默认展示“离当前时间最近”的那一条，并在它两侧留出窗口，便于上下双向加载
  useEffect(() => {
    if (!sortedMatches.length) {
      setRange({ start: 0, end: 0 });
      return;
    }
    const now = Date.now();
    let pivot = 0;
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < sortedMatches.length; i += 1) {
      const d = Math.abs(new Date(sortedMatches[i].utcDate).getTime() - now);
      if (d < best) {
        best = d;
        pivot = i;
      }
    }

    const half = Math.floor(PAGE_SIZE / 2);
    const start = Math.max(0, pivot - half);
    const end = Math.min(sortedMatches.length, start + PAGE_SIZE);
    setRange({ start, end });

    // 让视图定位在窗口中间附近（尽量把 pivot 放到可视区域中）
    requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (el) el.scrollTop = 0;
    });
  }, [sortedMatches]);

  const canLoadEarlier = range.start > 0; // 更早（更小的 utcDate）在数组更靠前
  const canLoadLater = range.end < sortedMatches.length; // 更晚（更大的 utcDate）在数组更靠后

  const loadEarlier = useCallback(() => {
    if (!canLoadEarlier) return;
    const newStart = Math.max(0, range.start - PAGE_SIZE);
    setRange((prev) => ({ start: newStart, end: prev.end }));
  }, [PAGE_SIZE, canLoadEarlier, range.start]);

  const loadLater = useCallback(() => {
    if (!canLoadLater) return;
    const newEnd = Math.min(sortedMatches.length, range.end + PAGE_SIZE);
    setRange((prev) => ({ start: prev.start, end: newEnd }));
  }, [PAGE_SIZE, canLoadLater, range.end, sortedMatches.length]);

  const handleMatchesScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (scrollTickingRef.current) return;
    scrollTickingRef.current = true;

    requestAnimationFrame(() => {
      scrollTickingRef.current = false;

      const prevTop = lastScrollTopRef.current;
      const currentTop = el.scrollTop;
      lastScrollTopRef.current = currentTop;

      const direction = currentTop > prevTop ? "down" : currentTop < prevTop ? "up" : "none";
      if (direction === "none") return;

      const nearTop = currentTop <= 24;
      const nearBottom = el.scrollHeight - (currentTop + el.clientHeight) <= 24;

      // 仅在用户真实滚动到边界时触发，避免进入页面自动无限加载
      if (direction === "up" && nearTop) loadEarlier();
      if (direction === "down" && nearBottom) loadLater();
    });
  }, [loadEarlier, loadLater]);

  return (
    <main className="mx-auto max-w-7xl p-6">
      <h1 className="mb-2 text-2xl font-bold">欧洲足球赛程与积分榜（{seasonLabel} 赛季）</h1>
      <p className="mb-6 text-sm text-gray-600">
        五大联赛与欧冠，数据来源：football-data.org（仅展示当前赛季，不使用数据库，不做定时刷新）
      </p>

      <div className="mb-6">
        <CompetitionTabs competitions={TRACKED_COMPETITIONS} selected={selected} onSelect={setSelected} />
      </div>

      {loading && <p className="text-sm text-gray-600">加载中...</p>}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {!loading && data && (
        <section className="space-y-8">
          {data.isMockData && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              当前为演示数据（未配置 token 或真实接口暂不可用）。
            </p>
          )}
          {data.warning && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{data.warning}</p>}

          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.competition.logoUrl ?? "/league-logos/pl.svg"}
              alt={data.competition.fullName ?? data.competition.name}
              className="h-12 w-12 object-contain"
            />
            <div className="min-w-0">
              <div className="truncate text-base font-semibold text-gray-900">{data.competition.fullName ?? data.competition.name}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubTab("matches")}
              className={`rounded-lg border px-3 py-2 text-sm transition ${
                subTab === "matches" ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-blue-400"
              }`}
            >
              赛程
            </button>
            <button
              type="button"
              onClick={() => setSubTab("standings")}
              className={`rounded-lg border px-3 py-2 text-sm transition ${
                subTab === "standings" ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-blue-400"
              }`}
            >
              积分榜
            </button>
          </div>

          {subTab === "matches" ? (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">{data.competition.name} - 赛程</h2>
              <div className="rounded-xl border border-gray-200 bg-white">
                <div className="max-h-[70vh] overflow-auto" ref={scrollContainerRef} onScroll={handleMatchesScroll}>
                  <div className="p-4">
                    <MatchesSectionList matches={visibleMatches} />
                    {!sortedMatches.length && <p className="text-sm text-gray-600">暂无赛程数据。</p>}
                    {sortedMatches.length > 0 && (
                      <p className="mt-3 text-xs text-gray-500">
                        首次展示离当前时间最近的比赛；向上滚动到顶部加载更早比赛，向下滚动到底部加载更晚比赛。
                      </p>
                    )}
                    {!canLoadEarlier && sortedMatches.length > 0 && <p className="mt-2 text-xs text-gray-500">已加载到最早。</p>}
                    {!canLoadLater && sortedMatches.length > 0 && <p className="mt-2 text-xs text-gray-500">已加载到最晚。</p>}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="mb-3 text-xl font-semibold">{data.competition.name} - 积分榜</h2>
              <StandingsTable rows={data.standings} />
            </div>
          )}
        </section>
      )}
    </main>
  );
}
