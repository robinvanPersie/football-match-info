import { NextResponse } from "next/server";
import { TRACKED_COMPETITIONS } from "@/lib/football-data";
import {
  getCompetitionInfo,
  getCompetitionMatches,
  getCompetitionStandings,
  getMockCompetitionInfo,
  getMockMatches,
  getMockStandings,
  hasApiToken,
  isMockDataEnabled,
} from "@/lib/football-data.server";

type RouteContext = {
  params: Promise<{
    code: string;
  }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { code: rawCode } = await params;
  const code = rawCode.toUpperCase();
  const competition = TRACKED_COMPETITIONS.find((item) => item.code === code);

  if (!competition) {
    return NextResponse.json({ error: "不支持的赛事代码" }, { status: 400 });
  }

  if (isMockDataEnabled()) {
    const info = getMockCompetitionInfo(code);
    return NextResponse.json({
      competition: {
        ...competition,
        fullName: info.name,
        logoUrl: info.emblem ?? competition.logoUrl,
      },
      matches: getMockMatches(code),
      standings: getMockStandings(),
      isMockData: true,
    });
  }

  if (!hasApiToken()) {
    return NextResponse.json(
      { error: "服务端缺少 FOOTBALL_DATA_API_TOKEN。" },
      { status: 503 },
    );
  }

  try {
    // 一个完整的缓存未命中会调用 football-data.org 的三个不同端点。
    const [info, matches, standings] = await Promise.all([
      getCompetitionInfo(code),
      getCompetitionMatches(code),
      getCompetitionStandings(code),
    ]);
    return NextResponse.json({
      competition: {
        ...competition,
        fullName: info.name,
        logoUrl: info.emblem ?? competition.logoUrl,
      },
      matches,
      standings,
      isMockData: false,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取真实数据失败" },
      { status: 502 },
    );
  }
}
