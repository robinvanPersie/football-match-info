import "server-only";

import {
  getCurrentSeasonStartYear,
  TRACKED_COMPETITIONS,
  type CompetitionInfo,
  type MatchItem,
  type StandingRow,
} from "@/lib/football-data";

const API_BASE_URL = "https://api.football-data.org/v4";
const UPSTREAM_CACHE_SECONDS = 5 * 60;

export function isMockDataEnabled() {
  return process.env.FOOTBALL_DATA_USE_MOCK === "true";
}

export function hasApiToken() {
  return Boolean(process.env.FOOTBALL_DATA_API_TOKEN);
}

async function fetchFromApi<T>(path: string): Promise<T> {
  const token = process.env.FOOTBALL_DATA_API_TOKEN;
  if (!token) {
    throw new Error("缺少 FOOTBALL_DATA_API_TOKEN，请在服务端 Secret 中配置。");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "X-Auth-Token": token,
    },
    next: { revalidate: UPSTREAM_CACHE_SECONDS },
  });

  if (!response.ok) {
    // 不把上游响应体透传给客户端，避免未来上游错误内容意外包含敏感信息。
    throw new Error(`football-data 请求失败（HTTP ${response.status}）`);
  }

  return response.json() as Promise<T>;
}

export async function getCompetitionMatches(code: string): Promise<MatchItem[]> {
  const season = getCurrentSeasonStartYear();
  const data = await fetchFromApi<{ matches: MatchItem[] }>(
    `/competitions/${code}/matches?season=${season}&status=SCHEDULED,LIVE,IN_PLAY,PAUSED,FINISHED`,
  );
  return data.matches ?? [];
}

export async function getCompetitionStandings(code: string): Promise<StandingRow[]> {
  const season = getCurrentSeasonStartYear();
  const data = await fetchFromApi<{ standings: Array<{ type: string; table: StandingRow[] }> }>(
    `/competitions/${code}/standings?season=${season}`,
  );
  const totalStanding = data.standings?.find((standing) => standing.type === "TOTAL");
  if (totalStanding?.table?.length) {
    return totalStanding.table;
  }

  // 欧冠等：常为分组积分榜，无 TOTAL 时合并各组并按积分排序后重排名次。
  const allRows = (data.standings ?? []).flatMap((standing) => standing.table ?? []);
  if (!allRows.length) return [];

  const sorted = [...allRows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });
  return sorted.map((row, index) => ({ ...row, position: index + 1 }));
}

export async function getCompetitionInfo(code: string): Promise<CompetitionInfo> {
  return fetchFromApi<CompetitionInfo>(`/competitions/${code}`);
}

export function getMockCompetitionInfo(code: string): CompetitionInfo {
  const competition = TRACKED_COMPETITIONS.find((item) => item.code === code);
  return {
    name: competition?.fullName ?? competition?.name ?? code,
    code,
    emblem: competition?.logoUrl ?? null,
  };
}

export function getMockMatches(code: string, now = Date.now()): MatchItem[] {
  const competitionName = TRACKED_COMPETITIONS.find((item) => item.code === code)?.name ?? code;
  const idBase = Math.floor(now / 1000) % 1_000_000;
  const baseCompetition = { name: competitionName, code };

  if (code === "CL") {
    return [
      {
        id: idBase + 1,
        utcDate: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
        status: "SCHEDULED",
        stage: "QUARTER_FINALS",
        matchday: null,
        homeTeam: { name: "Real Madrid" },
        awayTeam: { name: "Arsenal" },
        score: { fullTime: { home: null, away: null } },
        competition: baseCompetition,
      },
      {
        id: idBase + 2,
        utcDate: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
        status: "FINISHED",
        stage: "LAST_16",
        matchday: null,
        homeTeam: { name: "Barcelona" },
        awayTeam: { name: "Bayern Munich" },
        score: { fullTime: { home: 2, away: 1 } },
        competition: baseCompetition,
      },
      {
        id: idBase + 3,
        utcDate: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
        status: "FINISHED",
        stage: "GROUP_STAGE",
        matchday: 5,
        homeTeam: { name: "Inter" },
        awayTeam: { name: "Paris Saint-Germain" },
        score: { fullTime: { home: 1, away: 1 } },
        competition: baseCompetition,
      },
    ];
  }

  return [
    {
      id: idBase + 1,
      utcDate: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
      status: "SCHEDULED",
      stage: "REGULAR_SEASON",
      matchday: 29,
      homeTeam: { name: "Manchester City" },
      awayTeam: { name: "Arsenal" },
      score: { fullTime: { home: null, away: null } },
      competition: baseCompetition,
    },
    {
      id: idBase + 2,
      utcDate: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
      status: "FINISHED",
      stage: "REGULAR_SEASON",
      matchday: 8,
      homeTeam: { name: "Barcelona" },
      awayTeam: { name: "Bayern Munich" },
      score: { fullTime: { home: 2, away: 1 } },
      competition: baseCompetition,
    },
    {
      id: idBase + 3,
      utcDate: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      status: "IN_PLAY",
      stage: "REGULAR_SEASON",
      matchday: 30,
      homeTeam: { name: "Inter" },
      awayTeam: { name: "Paris Saint-Germain" },
      score: { fullTime: { home: 1, away: 1 } },
      competition: baseCompetition,
    },
  ];
}

export function getMockStandings(): StandingRow[] {
  return [
    { position: 1, team: { name: "Liverpool" }, playedGames: 28, won: 20, draw: 6, lost: 2, goalsFor: 62, goalsAgainst: 24, goalDifference: 38, points: 66 },
    { position: 2, team: { name: "Real Madrid" }, playedGames: 28, won: 19, draw: 5, lost: 4, goalsFor: 58, goalsAgainst: 27, goalDifference: 31, points: 62 },
    { position: 3, team: { name: "Bayer Leverkusen" }, playedGames: 28, won: 17, draw: 7, lost: 4, goalsFor: 55, goalsAgainst: 30, goalDifference: 25, points: 58 },
    { position: 4, team: { name: "Inter" }, playedGames: 28, won: 17, draw: 6, lost: 5, goalsFor: 54, goalsAgainst: 29, goalDifference: 25, points: 57 },
    { position: 5, team: { name: "Paris Saint-Germain" }, playedGames: 28, won: 16, draw: 7, lost: 5, goalsFor: 56, goalsAgainst: 33, goalDifference: 23, points: 55 },
  ];
}
