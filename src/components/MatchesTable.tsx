import { MatchItem } from "@/lib/football-data";

type Props = {
  matches: MatchItem[];
};

function formatDate(utcDate: string) {
  return new Date(utcDate).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatScore(match: MatchItem) {
  const home = match.score.fullTime.home;
  const away = match.score.fullTime.away;
  if (home == null || away == null) return "-";
  return `${home} : ${away}`;
}

export default function MatchesTable({ matches }: Props) {
  if (!matches.length) {
    return <p className="text-sm text-gray-600">暂无赛程数据。</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3">时间</th>
            <th className="px-4 py-3">主队</th>
            <th className="px-4 py-3">比分</th>
            <th className="px-4 py-3">客队</th>
            <th className="px-4 py-3">状态</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((match) => (
            <tr key={match.id} className="border-t border-gray-100">
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(match.utcDate)}</td>
              <td className="px-4 py-3">{match.homeTeam.name}</td>
              <td className="px-4 py-3 font-medium">{formatScore(match)}</td>
              <td className="px-4 py-3">{match.awayTeam.name}</td>
              <td className="px-4 py-3">{match.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
