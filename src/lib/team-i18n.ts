type TeamInfo = {
  zhName: string;
};

const TEAM_MAP: Record<string, TeamInfo> = {
  // Premier League
  "Manchester City": { zhName: "曼城" },
  "Manchester United": { zhName: "曼联" },
  Arsenal: { zhName: "阿森纳" },
  Liverpool: { zhName: "利物浦" },
  Chelsea: { zhName: "切尔西" },
  Tottenham: { zhName: "热刺" },
  "Newcastle United": { zhName: "纽卡斯尔" },
  "Aston Villa": { zhName: "阿斯顿维拉" },
  "West Ham United": { zhName: "西汉姆联" },
  "Brighton & Hove Albion": { zhName: "布莱顿" },
  "Crystal Palace": { zhName: "水晶宫" },
  "Wolverhampton Wanderers": { zhName: "狼队" },
  Wolves: { zhName: "狼队" },
  "Brentford FC": { zhName: "布伦特福德" },
  Brentford: { zhName: "布伦特福德" },
  "Fulham FC": { zhName: "富勒姆" },
  Fulham: { zhName: "富勒姆" },
  "Everton FC": { zhName: "埃弗顿" },
  Everton: { zhName: "埃弗顿" },
  "Nottingham Forest": { zhName: "诺丁汉森林" },
  "AFC Bournemouth": { zhName: "伯恩茅斯" },
  Bournemouth: { zhName: "伯恩茅斯" },
  "Leicester City": { zhName: "莱斯特城" },
  "Southampton FC": { zhName: "南安普顿" },
  Southampton: { zhName: "南安普顿" },
  "Ipswich Town": { zhName: "伊普斯维奇" },
  "Leeds United": { zhName: "利兹联" },
  "Burnley FC": { zhName: "伯恩利" },
  Burnley: { zhName: "伯恩利" },
  "Sheffield United": { zhName: "谢菲尔德联" },
  "Luton Town": { zhName: "卢顿" },

  // LaLiga
  Barcelona: { zhName: "巴塞罗那" },
  "Real Madrid": { zhName: "皇家马德里" },
  "Atlético Madrid": { zhName: "马德里竞技" },
  "Atletico Madrid": { zhName: "马德里竞技" },
  "Real Sociedad": { zhName: "皇家社会" },
  "Athletic Club": { zhName: "毕尔巴鄂竞技" },
  "Real Betis": { zhName: "皇家贝蒂斯" },
  Sevilla: { zhName: "塞维利亚" },
  "Sevilla FC": { zhName: "塞维利亚" },
  Valencia: { zhName: "瓦伦西亚" },
  "Valencia CF": { zhName: "瓦伦西亚" },
  Villarreal: { zhName: "比利亚雷亚尔" },
  "Villarreal CF": { zhName: "比利亚雷亚尔" },
  Girona: { zhName: "赫罗纳" },
  "Rayo Vallecano": { zhName: "巴列卡诺" },
  Getafe: { zhName: "赫塔费" },
  "Getafe CF": { zhName: "赫塔费" },
  "RC Celta": { zhName: "塞尔塔" },
  "Celta Vigo": { zhName: "塞尔塔" },
  Osasuna: { zhName: "奥萨苏纳" },
  "CA Osasuna": { zhName: "奥萨苏纳" },
  "UD Las Palmas": { zhName: "拉斯帕尔马斯" },
  "Deportivo Alavés": { zhName: "阿拉维斯" },
  "Deportivo Alaves": { zhName: "阿拉维斯" },
  "RCD Mallorca": { zhName: "马略卡" },
  "RCD Espanyol de Barcelona": { zhName: "西班牙人" },
  Espanyol: { zhName: "西班牙人" },
  "Real Valladolid": { zhName: "巴拉多利德" },
  "CD Leganés": { zhName: "莱加内斯" },
  "CD Leganes": { zhName: "莱加内斯" },

  // Bundesliga
  "Bayern Munich": { zhName: "拜仁慕尼黑" },
  "Borussia Dortmund": { zhName: "多特蒙德" },
  "Bayer Leverkusen": { zhName: "勒沃库森" },
  "RB Leipzig": { zhName: "莱比锡RB" },
  "VfB Stuttgart": { zhName: "斯图加特" },
  Stuttgart: { zhName: "斯图加特" },
  "Eintracht Frankfurt": { zhName: "法兰克福" },
  "SC Freiburg": { zhName: "弗赖堡" },
  Freiburg: { zhName: "弗赖堡" },
  "1. FC Union Berlin": { zhName: "柏林联合" },
  "Union Berlin": { zhName: "柏林联合" },
  "Borussia Mönchengladbach": { zhName: "门兴格拉德巴赫" },
  "Borussia Monchengladbach": { zhName: "门兴格拉德巴赫" },
  "TSG 1899 Hoffenheim": { zhName: "霍芬海姆" },
  Hoffenheim: { zhName: "霍芬海姆" },
  "VfL Wolfsburg": { zhName: "沃尔夫斯堡" },
  Wolfsburg: { zhName: "沃尔夫斯堡" },
  "SV Werder Bremen": { zhName: "不莱梅" },
  Bremen: { zhName: "不莱梅" },
  "FC Augsburg": { zhName: "奥格斯堡" },
  Augsburg: { zhName: "奥格斯堡" },
  "1. FSV Mainz 05": { zhName: "美因茨" },
  Mainz: { zhName: "美因茨" },
  "FC St. Pauli": { zhName: "圣保利" },
  "Holstein Kiel": { zhName: "荷尔斯泰因基尔" },
  "VfL Bochum 1848": { zhName: "波鸿" },
  Bochum: { zhName: "波鸿" },
  "FC Heidenheim 1846": { zhName: "海登海姆" },
  Heidenheim: { zhName: "海登海姆" },
  "FC Bayern München": { zhName: "拜仁慕尼黑" },

  // Serie A
  Inter: { zhName: "国际米兰" },
  "FC Internazionale Milano": { zhName: "国际米兰" },
  "AC Milan": { zhName: "AC米兰" },
  Juventus: { zhName: "尤文图斯" },
  Napoli: { zhName: "那不勒斯" },
  Roma: { zhName: "罗马" },
  Lazio: { zhName: "拉齐奥" },
  "SS Lazio": { zhName: "拉齐奥" },
  Atalanta: { zhName: "亚特兰大" },
  "Atalanta BC": { zhName: "亚特兰大" },
  Fiorentina: { zhName: "佛罗伦萨" },
  "ACF Fiorentina": { zhName: "佛罗伦萨" },
  Bologna: { zhName: "博洛尼亚" },
  "Bologna FC 1909": { zhName: "博洛尼亚" },
  Torino: { zhName: "都灵" },
  "Torino FC": { zhName: "都灵" },
  Udinese: { zhName: "乌迪内斯" },
  "Udinese Calcio": { zhName: "乌迪内斯" },
  Genoa: { zhName: "热那亚" },
  "Genoa CFC": { zhName: "热那亚" },
  "Hellas Verona": { zhName: "维罗纳" },
  "Hellas Verona FC": { zhName: "维罗纳" },
  Cagliari: { zhName: "卡利亚里" },
  "Cagliari Calcio": { zhName: "卡利亚里" },
  Lecce: { zhName: "莱切" },
  "US Lecce": { zhName: "莱切" },
  Monza: { zhName: "蒙扎" },
  "AC Monza": { zhName: "蒙扎" },
  Empoli: { zhName: "恩波利" },
  "Empoli FC": { zhName: "恩波利" },
  Parma: { zhName: "帕尔马" },
  "Parma Calcio 1913": { zhName: "帕尔马" },
  Como: { zhName: "科莫" },
  "Como 1907": { zhName: "科莫" },
  Venezia: { zhName: "威尼斯" },
  "Venezia FC": { zhName: "威尼斯" },

  // Ligue 1
  "Paris Saint-Germain": { zhName: "巴黎圣日耳曼" },
  PSG: { zhName: "巴黎圣日耳曼" },
  "Olympique de Marseille": { zhName: "马赛" },
  Marseille: { zhName: "马赛" },
  "AS Monaco": { zhName: "摩纳哥" },
  Monaco: { zhName: "摩纳哥" },
  "Olympique Lyonnais": { zhName: "里昂" },
  Lyon: { zhName: "里昂" },
  "LOSC Lille": { zhName: "里尔" },
  Lille: { zhName: "里尔" },
  Rennes: { zhName: "雷恩" },
  "Stade Rennais FC 1901": { zhName: "雷恩" },
  Nice: { zhName: "尼斯" },
  "OGC Nice": { zhName: "尼斯" },
  Lens: { zhName: "朗斯" },
  "RC Lens": { zhName: "朗斯" },
  Nantes: { zhName: "南特" },
  "FC Nantes": { zhName: "南特" },
  Reims: { zhName: "兰斯" },
  "Stade de Reims": { zhName: "兰斯" },
  Strasbourg: { zhName: "斯特拉斯堡" },
  "RC Strasbourg Alsace": { zhName: "斯特拉斯堡" },
  Toulouse: { zhName: "图卢兹" },
  "Toulouse FC": { zhName: "图卢兹" },
  Brest: { zhName: "布雷斯特" },
  "Stade Brestois 29": { zhName: "布雷斯特" },
  Auxerre: { zhName: "欧塞尔" },
  "AJ Auxerre": { zhName: "欧塞尔" },

  // UEFA Champions League 常见写法/别名
  "FC Barcelona": { zhName: "巴塞罗那" },
  "Real Madrid CF": { zhName: "皇家马德里" },
};

function normalizeTeamKey(name: string) {
  return (
    name
    .trim()
    .replace(/\u2019/g, "'")
    .replace(/[-‐‑‒–—―]/g, " ")
    .replace(/[.·]/g, " ")
    .replace(/[(),]/g, " ")
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
  );
}

const NORMALIZED_TEAM_MAP: Record<string, TeamInfo> = Object.fromEntries(
  Object.entries(TEAM_MAP).map(([k, v]) => [normalizeTeamKey(k), v]),
);

export function getTeamZhName(originalName: string) {
  const direct = TEAM_MAP[originalName]?.zhName;
  if (direct) return direct;

  const normalized = normalizeTeamKey(originalName);
  const normalizedHit = NORMALIZED_TEAM_MAP[normalized]?.zhName;
  if (normalizedHit) return normalizedHit;

  // 兜底：去掉常见前后缀（FC/CF/SC/AC/AS/SS 等）再尝试匹配
  const stripped = normalized
    .replace(/^(fc|cf|sc|ac|as|ss|ssc|us|ud|rc|cd|ca)\s+/g, "")
    .replace(/\s+(fc|cf|sc|ac|as|ss|ssc|us|ud|rc|cd|ca)$/g, "")
    .trim();

  return NORMALIZED_TEAM_MAP[stripped]?.zhName ?? originalName;
}

