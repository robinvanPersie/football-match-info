# Football Match Info / 欧洲足球赛程与积分榜

基于 [football-data.org](https://www.football-data.org/) 开放 API 的 Web 应用，在浏览器中查看**欧洲主流联赛**的**当前赛季**赛程与积分榜。数据在请求时从 API 拉取，**不依赖本地数据库**（也未实现定时轮询，刷新页面即重新获取）。

## 技术栈

- **框架**：[Next.js 14](https://nextjs.org/)（App Router）+ **TypeScript**
- **样式**：[Tailwind CSS](https://tailwindcss.com/)
- **数据**：football-data **v4** REST API（服务端请求，Token 不暴露给浏览器）

## 功能概览

- **赛事切换**：英超、西甲、德甲、意甲、法甲、欧冠（Tab）
- **联赛信息**：每个赛事下展示 **联赛徽标**（优先使用 API 的 `emblem`）与**官方赛事名称**
- **赛程**
  - 仅**当前赛季**比赛
  - 按**日期分 Section**，日期栏可**吸顶**；单场比赛展示**开球时间**、**比分**、**状态**
  - 队名**中文**（常见球队映射表）+ **队徽**（API 提供时）
  - 联赛用「第 N 轮」；**欧冠**优先展示**赛段**（如小组赛、八分之一决赛、四分之一决赛、半决赛、决赛），替代轮次文案
  - 双向滚动加载更多历史/未来场次（交互触发，避免自动无限加载）
- **积分榜**：中文队名 + 队徽；欧冠若无常规模糊「TOTAL」积分榜，会尝试合并分组数据以便展示

若未配置 Token 或接口报错，服务端接口会返回错误；前端会展示错误提示，并在已有可用缓存时继续展示缓存数据。

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置 API Token（推荐）

在 [football-data.org](https://www.football-data.org/client/register) 注册可免费获取 Token（有速率与赛事范围限制，以官网说明为准）。

复制示例环境文件并写入 Token：

```bash
cp .env.example .env.local
```

编辑 `.env.local`：

```bash
FOOTBALL_DATA_API_TOKEN=你的_token
```

`.env.local` 已在 `.gitignore` 中忽略，**请勿提交到 Git**。

### 3. 本地开发

```bash
npm run dev
```

浏览器访问：<http://localhost:3000>

开发脚本开启了 `WATCHPACK_POLLING`，以减轻部分环境下文件监听异常。

### 4. 生产构建

```bash
npm run build
npm start
```

### 5. 代码检查

```bash
npm run lint
```

## 环境变量

| 变量名 | 说明 |
|--------|------|
| `FOOTBALL_DATA_API_TOKEN` | football-data.org 提供的 API Token；不配则使用演示数据 |

## 目录结构（简要）

```
src/
  app/
    page.tsx                 # 首页：赛事 Tab、赛程 / 积分榜子 Tab
    api/competitions/[code]/route.ts  # 聚合赛程、积分榜、赛事信息
  components/
    CompetitionTabs.tsx
    MatchesSectionList.tsx   # 按日期分组的赛程列表
    StandingsTable.tsx
  lib/
    football-data.ts        # API 封装与赛季计算
    team-i18n.ts            # 俱乐部队名中英文映射
    match-stage-i18n.ts     # 欧冠等杯赛 stage → 中文赛段
public/
  league-logos/             # 本地占位联赛徽标（外链失败时的兜底）
```

## License

ISC（与 `package.json` 一致；若入库开源可再改为 MIT 等并补充 `LICENSE` 文件）。
