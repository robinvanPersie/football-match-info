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

若未配置 Token 或接口报错，会使用**内置演示数据**，页面会有相应提示。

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

## GitHub Actions 与 API Token（不要提交到仓库）

**原则**：`FOOTBALL_DATA_API_TOKEN` 只放在**私密配置**里，**永远不要** `git add` 进仓库。本地已用 `.gitignore` 忽略 `.env.local`、`.env*.local`。

---

### 方法一：只在托管网站后台配置（不配 GitHub Secrets）

适用：能在 **Vercel / Netlify / Railway / Render** 等平台绑定仓库或手动部署。  
在对应网站的 **Environment Variables** 里添加 `FOOTBALL_DATA_API_TOKEN` 即可。

若你无法使用「用 GitHub 账号登录 Vercel」这类集成，可改用 **邮箱注册** 同一平台或其它平台（如 Render、Railway），再在控制台单独填写环境变量，**不必**依赖 GitHub OAuth。

---

### 方法二：只用 GitHub Encrypted Secrets（推荐给 CI / 需在 Action 里用 Token 时）

把 Token 存在 **GitHub 仓库的加密 Secret** 里，工作流用 `${{ secrets.名称 }}` 引用，**不会**出现在代码、提交记录或（若注意不打印）日志明文里。

#### 具体操作步骤

1. **打开仓库 Secrets 页面**  
   GitHub 打开你的仓库 → 顶部 **Settings** → 左侧 **Secrets and variables** → **Actions**。

2. **新建 Secret**  
   点击 **New repository secret**。  
   - **Name**（名称必须与工作流一致）：`FOOTBALL_DATA_API_TOKEN`  
   - **Secret**：粘贴你在 [football-data.org](https://www.football-data.org/client/register) 申请的 API Token。  
   → 点击 **Add secret**。

3. **保存后**  
   无法再查看明文，只能 **Update** 替换或 **Remove** 删除；若泄露可去 football-data 网站轮换 Token，并在此更新 Secret。

4. **与工作流配合**  
   本仓库的 `.github/workflows/ci.yml` 已在 job 级设置：

   ```yaml
   env:
     FOOTBALL_DATA_API_TOKEN: ${{ secrets.FOOTBALL_DATA_API_TOKEN }}
   ```

   这样在 CI 里执行 `npm run build` 时，若将来构建步骤需要读该环境变量，即可使用。**请勿**在 workflow 里写 `echo $FOOTBALL_DATA_API_TOKEN` 之类命令，以免日志泄漏。

5. **Fork PR 说明**  
   来自 **fork** 的 Pull Request 默认拿不到你仓库的 Secrets，对应变量为空，一般仍可完成 `lint` / `build`（本项目构建不强制调用真实 API）。

6. **上线站点仍要有运行环境**  
   GitHub Secrets 解决的是「Token 存在哪、CI 怎么用」。真正对外提供访问的网站仍需部署到某台服务器或托管平台；在那里一般要再配置**同名**环境变量 `FOOTBALL_DATA_API_TOKEN`（可用邮箱注册平台，不依赖 GitHub 登录第三方）。若你愿意全部由 Actions 部署，可把托管平台给出的 Token 也做成 Secrets，单独写一个 `deploy` 工作流（需按平台文档配置）。

---

### 小结

| 场景 | 做法 |
|------|------|
| 只想 CI 能访问 Token、不写进仓库 | 按 **方法二** 在 GitHub 添加 Secret，已与本仓库 `ci.yml` 对齐 |
| 不想用「GitHub 登录 Vercel」 | 用 **邮箱** 注册 Vercel/Render/Railway 等，只在控制台填环境变量（方法一），或继续用方法二管 CI，部署平台另配同名变量 |

## 说明与限制

- **赛季**：程序按「欧洲常用跨年赛季」规则推算当前赛季起始年（约每年 7 月起算新赛季），与 API 的 `season` 参数一致。
- **速率**：免费 Token 通常有每分钟调用次数限制，请避免短时间大量刷新。
- **欧冠**：若官方接口对某项资源返回错误，页面可能回退演示数据或部分为空，以接口实际响应为准。

## 开源与仓库

远程示例：

```bash
git remote add origin git@github.com:robinvanPersie/football-match-info.git
```

（若已添加 `origin`，只需按需 `git push`。）

## License

ISC（与 `package.json` 一致；若入库开源可再改为 MIT 等并补充 `LICENSE` 文件）。
