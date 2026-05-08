import { MatchItem } from "@/lib/football-data";
import { getScheduleRoundLabel } from "@/lib/match-stage-i18n";
import { getTeamZhName } from "@/lib/team-i18n";

type Props = {
  matches: MatchItem[];
};

function formatDateKey(utcDate: string) {
  // 用本地日期分组展示（更符合用户直觉）
  return new Date(utcDate).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
}

function formatScore(match: MatchItem) {
  const home = match.score.fullTime.home;
  const away = match.score.fullTime.away;
  if (home == null || away == null) return "-";
  return `${home} : ${away}`;
}

function formatKickoffTime(utcDate: string) {
  return new Date(utcDate).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function TeamWithLogo({ name, crest }: { name: string; crest?: string | null }) {
  const zhName = getTeamZhName(name);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {crest ? (
        // 用 img 避免额外配置 next/image remotePatterns
        // eslint-disable-next-line @next/next/no-img-element
        <img src={crest} alt={zhName} className="h-5 w-5 rounded-sm object-contain" />
      ) : (
        <div className="h-5 w-5 rounded-sm bg-gray-200" />
      )}
      <span className="truncate text-sm font-medium text-gray-900">{zhName}</span>
    </div>
  );
}

export default function MatchesSectionList({ matches }: Props) {
  if (!matches.length) {
    return <p className="text-sm text-gray-600">暂无赛程数据。</p>;
  }

  const sections: Array<{ dateLabel: string; items: MatchItem[] }> = [];
  const map = new Map<string, MatchItem[]>();

  for (const m of matches) {
    const key = formatDateKey(m.utcDate);
    const arr = map.get(key);
    if (arr) arr.push(m);
    else map.set(key, [m]);
  }

  for (const [dateLabel, items] of map.entries()) {
    sections.push({ dateLabel, items });
  }

  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section key={section.dateLabel} className="rounded-xl border border-gray-200 bg-white">
          <div className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 px-4 py-3 text-sm font-semibold text-gray-900 backdrop-blur">
            {section.dateLabel}
          </div>
          <ul className="divide-y divide-gray-100">
            {section.items.map((match) => {
              const roundLabel = getScheduleRoundLabel(match);
              return (
              <li key={match.id} className="px-4 py-3">
                <div className="grid grid-cols-1 items-center gap-2 md:grid-cols-[auto_1fr_auto_1fr_auto]">
                  <div className="text-xs font-medium tabular-nums text-gray-500 md:pr-2">
                    {formatKickoffTime(match.utcDate)}
                  </div>

                  <TeamWithLogo name={match.homeTeam.name} crest={match.homeTeam.crest} />

                  <div className="justify-self-start md:justify-self-center">
                    <div className="rounded-lg bg-gray-50 px-3 py-1 text-center text-sm font-semibold text-gray-900">
                      {formatScore(match)}
                    </div>
                    {roundLabel && (
                      <div className="mt-1 text-center text-xs text-gray-500">{roundLabel}</div>
                    )}
                  </div>

                  <div className="md:justify-self-end">
                    <TeamWithLogo name={match.awayTeam.name} crest={match.awayTeam.crest} />
                  </div>

                  <div className="text-right text-xs text-gray-500">{match.status}</div>
                </div>
              </li>
            );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

