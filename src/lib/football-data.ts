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
