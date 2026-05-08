import type { MatchItem } from "@/lib/football-data";

/** football-data.org Match.stage 枚举 → 简短中文赛段名 */
const STAGE_ZH: Record<string, string> = {
  GROUP_STAGE: "小组赛",
  PRELIMINARY_ROUND: "预选赛",
  QUALIFICATION: "资格赛",
  QUALIFICATION_ROUND_1: "资格赛第1轮",
  QUALIFICATION_ROUND_2: "资格赛第2轮",
  QUALIFICATION_ROUND_3: "资格赛第3轮",
  PLAYOFF_ROUND_1: "附加赛第1轮",
  PLAYOFF_ROUND_2: "附加赛第2轮",
  PLAYOFFS: "附加赛",
  LAST_64: "1/32决赛",
  LAST_32: "1/16决赛",
  LAST_16: "八分之一决赛",
  QUARTER_FINALS: "四分之一决赛",
  SEMI_FINALS: "半决赛",
  FINAL: "决赛",
  THIRD_PLACE: "三四名决赛",
  ROUND_1: "第1轮",
  ROUND_2: "第2轮",
  ROUND_3: "第3轮",
  ROUND_4: "第4轮",
};

export function formatStageToZh(stage?: string | null): string | null {
  if (!stage) return null;
  if (stage === "REGULAR_SEASON") return null;
  return STAGE_ZH[stage] ?? null;
}

/**
 * 赛程比分下方文案：欧冠优先展示赛段（替代「第 X 轮」）；联赛仍用轮次。
 */
export function getScheduleRoundLabel(match: MatchItem): string | null {
  const code = match.competition?.code?.toUpperCase();
  const stageZh = formatStageToZh(match.stage);

  if (code === "CL") {
    if (stageZh) return stageZh;
    if (match.matchday != null && match.matchday > 0) {
      return `第 ${match.matchday} 轮`;
    }
    return null;
  }

  if (match.matchday != null && match.matchday > 0) {
    return `第 ${match.matchday} 轮`;
  }
  return stageZh;
}
