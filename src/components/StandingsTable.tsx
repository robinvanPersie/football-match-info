import { StandingRow } from "@/lib/football-data";
import { getTeamZhName } from "@/lib/team-i18n";

type Props = {
  rows: StandingRow[];
};

export default function StandingsTable({ rows }: Props) {
  if (!rows.length) {
    return <p className="text-sm text-gray-600">暂无积分榜数据（欧冠小组赛阶段可能会分组返回）。</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3">排名</th>
            <th className="px-4 py-3">球队</th>
            <th className="px-4 py-3">场次</th>
            <th className="px-4 py-3">胜</th>
            <th className="px-4 py-3">平</th>
            <th className="px-4 py-3">负</th>
            <th className="px-4 py-3">进/失</th>
            <th className="px-4 py-3">净胜球</th>
            <th className="px-4 py-3">积分</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.team.name} className="border-t border-gray-100">
              <td className="px-4 py-3">{row.position}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  {row.team.crest ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.team.crest} alt={getTeamZhName(row.team.name)} className="h-5 w-5 rounded-sm object-contain" />
                  ) : (
                    <div className="h-5 w-5 rounded-sm bg-gray-200" />
                  )}
                  <span className="font-medium">{getTeamZhName(row.team.name)}</span>
                </div>
              </td>
              <td className="px-4 py-3">{row.playedGames}</td>
              <td className="px-4 py-3">{row.won}</td>
              <td className="px-4 py-3">{row.draw}</td>
              <td className="px-4 py-3">{row.lost}</td>
              <td className="px-4 py-3">
                {row.goalsFor}/{row.goalsAgainst}
              </td>
              <td className="px-4 py-3">{row.goalDifference}</td>
              <td className="px-4 py-3">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
