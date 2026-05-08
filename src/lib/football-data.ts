const API_BASE_URL = "https://api.football-data.org/v4";

export type Competition = {
  code: string;
  name: string;
  fullName?: string;
  logoUrl?: string;
};

export type CompetitionInfo = {
  name: string;
  code?: string;
  emblem?: string | null;
};

export type MatchItem = {
  id: number;
  utcDate: string;
  status: string;
  /** 杯赛淘汰赛阶段：LAST_16 / QUARTER_FINALS / SEMI_FINALS / FINAL / GROUP_STAGE 等 */
  stage?: string | null;
  matchday?: number | null;
  homeTeam: { name: string; crest?: string | null };
  awayTeam: { name: string; crest?: string | null };
  score: {
    fullTime: { home: number | null; away: number | null };
  };
  competition: { name: string; code?: string };
};

export type StandingRow = {
  position: number;
  team: { name: string; crest?: string | null };
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export const TRACKED_COMPETITIONS: Competition[] = [
  {
    code: "PL",
    name: "英超",
    fullName: "英格兰足球超级联赛（Premier League）",
    logoUrl: "/league-logos/pl.svg",
  },
  {
    code: "PD",
    name: "西甲",
    fullName: "西班牙足球甲级联赛（LaLiga）",
    logoUrl: "/league-logos/pd.svg",
  },
  {
    code: "BL1",
    name: "德甲",
    fullName: "德国足球甲级联赛（Bundesliga）",
    logoUrl: "/league-logos/bl1.svg",
  },
  {
    code: "SA",
    name: "意甲",
    fullName: "意大利足球甲级联赛（Serie A）",
    logoUrl: "/league-logos/sa.svg",
  },
  {
    code: "FL1",
    name: "法甲",
    fullName: "法国足球甲级联赛（Ligue 1）",
    logoUrl: "/league-logos/fl1.svg",
  },
  {
    code: "CL",
    name: "欧冠",
    fullName: "欧洲冠军联赛（UEFA Champions League）",
    logoUrl: "/league-logos/cl.svg",
  },
];

export function getCurrentSeasonStartYear(now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  // 欧洲主流联赛按跨年赛季计算，7月后视为新赛季起始年
  return month >= 7 ? year : year - 1;
}

export function getCurrentSeasonLabel(now = new Date()) {
  const startYear = getCurrentSeasonStartYear(now);
  return `${startYear}-${startYear + 1}`;
}

export function hasApiToken() {
  return Boolean(process.env.FOOTBALL_DATA_API_TOKEN);
}

async function fetchFromApi<T>(path: string): Promise<T> {
  const token = process.env.FOOTBALL_DATA_API_TOKEN;
  if (!token) {
    throw new Error("缺少 FOOTBALL_DATA_API_TOKEN，请在 .env.local 中配置。");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "X-Auth-Token": token,
    },
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(`football-data 请求失败: ${res.status} ${message}`);
  }

  return res.json() as Promise<T>;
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
  const totalStanding = data.standings?.find((s) => s.type === "TOTAL");
  if (totalStanding?.table?.length) {
    return totalStanding.table;
  }
  // 欧冠等：常为分组积分榜，无 TOTAL 时合并各组并按积分排序后重排名次
  const allRows = (data.standings ?? []).flatMap((s) => s.table ?? []);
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

export function getMockMatches(code: string): MatchItem[] {
  const competitionName = TRACKED_COMPETITIONS.find((item) => item.code === code)?.name ?? code;
  const now = Date.now();

  const baseCompetition = { name: competitionName, code };

  if (code === "CL") {
    return [
      {
        id: Number(`${Date.now()}`.slice(-6)) + 1,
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
        id: Number(`${Date.now()}`.slice(-6)) + 2,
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
        id: Number(`${Date.now()}`.slice(-6)) + 3,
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
      id: Number(`${Date.now()}`.slice(-6)) + 1,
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
      id: Number(`${Date.now()}`.slice(-6)) + 2,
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
      id: Number(`${Date.now()}`.slice(-6)) + 3,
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
