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

type CachedApiResponse = ApiResponse & {
  matchesFetchedAt: number;
  standingsFetchedAt: number;
};

const MATCHES_CACHE_TTL_MS = 2 * 60 * 1000;
const STANDINGS_CACHE_TTL_MS = 2 * 60 * 1000;

function isCachedDataFresh(cached: CachedApiResponse, tab: "matches" | "standings", now: number) {
  const fetchedAt = tab === "matches" ? cached.matchesFetchedAt : cached.standingsFetchedAt;
  const ttl = tab === "matches" ? MATCHES_CACHE_TTL_MS : STANDINGS_CACHE_TTL_MS;
  return now - fetchedAt < ttl;
}

function getSeasonStatus(matches: MatchItem[]) {
  if (!matches.length) {
    return {
      label: "暂无赛程",
      className: "border-gray-200 bg-gray-100 text-gray-600",
    };
  }

  const statuses = matches.map((match) => match.status);
  const allFinished = statuses.every((status) => status === "FINISHED");
  if (allFinished) {
    return {
      label: "赛季已结束",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  const allScheduled = statuses.every((status) => status === "SCHEDULED" || status === "TIMED");
  if (allScheduled) {
    return {
      label: "赛季未开始",
      className: "border-sky-200 bg-sky-50 text-sky-700",
    };
  }

  const hasLiveMatch = statuses.some((status) => ["LIVE", "IN_PLAY", "PAUSED"].includes(status));
  return {
    label: hasLiveMatch ? "比赛进行中" : "赛季进行中",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  };
}

function SeasonStatusBadge({ matches }: { matches: MatchItem[] }) {
  const status = getSeasonStatus(matches);

  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}>
      {status.label}
    </span>
  );
}

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-gray-200 ${className}`} />;
}

function MatchesSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonBlock className="h-7 w-28" />
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="p-4">
          <div className="space-y-6">
            {[0, 1].map((section) => (
              <section key={section} className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-4 py-3">
                  <SkeletonBlock className="h-5 w-36" />
                </div>
                <ul className="divide-y divide-gray-100">
                  {[0, 1, 2].map((row) => (
                    <li key={row} className="px-3 py-3 sm:px-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <SkeletonBlock className="h-4 w-11" />
                          <SkeletonBlock className="h-4 w-16" />
                          <SkeletonBlock className="h-4 w-14" />
                        </div>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <SkeletonBlock className="h-5 w-5 shrink-0" />
                            <SkeletonBlock className="h-5 w-24 max-w-full" />
                          </div>
                          <SkeletonBlock className="h-7 w-16" />
                          <div className="flex min-w-0 items-center justify-end gap-2">
                            <SkeletonBlock className="h-5 w-24 max-w-full" />
                            <SkeletonBlock className="h-5 w-5 shrink-0" />
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StandingsSkeleton() {
  return (
    <div>
      <SkeletonBlock className="mb-3 h-7 w-32" />
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-[3rem_1fr_3rem_3rem_3rem_3rem_4rem_4rem_3rem] gap-3 bg-gray-50 px-4 py-3">
            {Array.from({ length: 9 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-4 w-full" />
            ))}
          </div>
          <div className="divide-y divide-gray-100">
            {Array.from({ length: 6 }).map((_, row) => (
              <div key={row} className="grid grid-cols-[3rem_1fr_3rem_3rem_3rem_3rem_4rem_4rem_3rem] items-center gap-3 px-4 py-3">
                <SkeletonBlock className="h-5 w-5" />
                <div className="flex min-w-0 items-center gap-2">
                  <SkeletonBlock className="h-5 w-5 shrink-0" />
                  <SkeletonBlock className="h-5 w-28 max-w-full" />
                </div>
                {Array.from({ length: 7 }).map((_, index) => (
                  <SkeletonBlock key={index} className="h-5 w-full" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompetitionSkeleton({ subTab }: { subTab: "matches" | "standings" }) {
  return (
    <section className="space-y-8">
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
        <SkeletonBlock className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <SkeletonBlock className="h-5 w-64 max-w-full" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-10 w-16" />
        <SkeletonBlock className="h-10 w-20" />
      </div>

      {subTab === "matches" ? <MatchesSkeleton /> : <StandingsSkeleton />}
    </section>
  );
}

function RetryingNotice() {
  return (
    <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-700">
      上次请求失败，正在重新请求数据...
    </p>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-xl font-semibold text-gray-400">
        !
      </div>
      <h2 className="text-lg font-semibold text-gray-900">暂无可展示的数据</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600">
        当前请求没有成功，也没有可用的本地缓存。请稍后重新切换赛事或检查网络与 API Token。
      </p>
      <p className="mx-auto mt-4 max-w-md rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">{message}</p>
    </section>
  );
}

export default function HomePage() {
  const PAGE_SIZE = 10;
  const seasonLabel = getCurrentSeasonLabel();
  const [selected, setSelected] = useState("PL");
  const [subTab, setSubTab] = useState<"matches" | "standings">("matches");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const competitionCacheRef = useRef<Record<string, CachedApiResponse>>({});
  const hasRequestFailedRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const scrollTickingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function loadCompetition() {
      const cached = competitionCacheRef.current[selected];
      const now = Date.now();

      if (cached) {
        setData(cached);
      } else {
        setData(null);
      }

      if (cached && isCachedDataFresh(cached, subTab, now)) {
        setLoading(false);
        setRetrying(false);
        setError(null);
        return;
      }

      setRetrying(hasRequestFailedRef.current);
      setLoading(!cached);
      setError(null);
      try {
        const res = await fetch(`/api/competitions/${selected}`, { cache: "no-store" });
        const json = (await res.json()) as ApiResponse;
        if (!res.ok) {
          throw new Error(json.error ?? "请求失败");
        }
        if (!cancelled) {
          const fetchedAt = Date.now();
          const cachedJson: CachedApiResponse = {
            ...json,
            matchesFetchedAt: fetchedAt,
            standingsFetchedAt: fetchedAt,
          };
          competitionCacheRef.current[selected] = cachedJson;
          hasRequestFailedRef.current = false;
          setData(cachedJson);
        }
      } catch (err) {
        if (!cancelled) {
          hasRequestFailedRef.current = true;
          setError(err instanceof Error ? err.message : "加载失败");
          if (!cached) {
            setData(null);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRetrying(false);
        }
      }
    }

    loadCompetition();
    return () => {
      cancelled = true;
    };
  }, [selected, subTab]);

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
  // 数据集变化时必须同步重置分页窗口；这是有意的派生状态同步。
  /* eslint-disable react-hooks/set-state-in-effect */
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
  /* eslint-enable react-hooks/set-state-in-effect */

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
    <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-7">
      <header className="mb-6 space-y-4">
        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-4 py-4 shadow-sm shadow-gray-200/70 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                当前赛季
              </span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-600">
                {seasonLabel}
              </span>
              {data && <SeasonStatusBadge matches={data.matches} />}
            </div>
            <h1 className="text-2xl font-bold text-gray-950 sm:text-3xl">欧洲足球赛程与积分榜</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600">
              五大联赛与欧冠实时数据视图，来源 football-data.org，仅展示当前赛季。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm sm:flex sm:items-center">
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-xs font-medium text-gray-500">赛事</div>
              <div className="font-semibold text-gray-950">{TRACKED_COMPETITIONS.length} 项</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-xs font-medium text-gray-500">缓存</div>
              <div className="font-semibold text-gray-950">2 分钟</div>
            </div>
          </div>
        </div>

        <CompetitionTabs competitions={TRACKED_COMPETITIONS} selected={selected} onSelect={setSelected} />
      </header>

      {retrying && <RetryingNotice />}
      {error && data && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && !data && <CompetitionSkeleton subTab={subTab} />}
      {!loading && error && !data && <EmptyState message={error} />}

      {!loading && data && (
        <section className="space-y-8">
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

          <div className="relative inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm shadow-gray-200/70">
            <span
              className="absolute bottom-1 left-6 h-0.5 w-10 rounded-full bg-cyan-600 transition-transform duration-300 ease-out"
              style={{ transform: subTab === "standings" ? "translateX(5rem)" : "translateX(0)" }}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setSubTab("matches")}
              className={`relative z-10 w-20 rounded-lg px-4 pb-3 pt-2 text-sm font-semibold transition ${
                subTab === "matches" ? "text-cyan-700" : "text-gray-600 hover:bg-gray-100 hover:text-gray-950"
              }`}
            >
              赛程
            </button>
            <button
              type="button"
              onClick={() => setSubTab("standings")}
              className={`relative z-10 w-20 rounded-lg px-4 pb-3 pt-2 text-sm font-semibold transition ${
                subTab === "standings" ? "text-cyan-700" : "text-gray-600 hover:bg-gray-100 hover:text-gray-950"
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
