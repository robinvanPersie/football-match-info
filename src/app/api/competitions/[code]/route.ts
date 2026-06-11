import { NextResponse } from "next/server";
import {
  getCompetitionInfo,
  getCompetitionMatches,
  getCompetitionStandings,
  hasApiToken,
  TRACKED_COMPETITIONS,
} from "@/lib/football-data";

type RouteContext = {
  params: {
    code: string;
  };
};

export async function GET(_req: Request, { params }: RouteContext) {
  const code = params.code.toUpperCase();
  const competition = TRACKED_COMPETITIONS.find((item) => item.code === code);

  if (!competition) {
    return NextResponse.json({ error: "不支持的赛事代码" }, { status: 400 });
  }

  if (!hasApiToken()) {
    return NextResponse.json({ error: "缺少 FOOTBALL_DATA_API_TOKEN，请在 .env.local 中配置。" }, { status: 503 });
  }

  try {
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
    return NextResponse.json({ error: error instanceof Error ? error.message : "获取真实数据失败" }, { status: 502 });
  }
}
