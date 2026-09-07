# Football Match Info / 欧洲足球赛程与积分榜

基于 [football-data.org](https://www.football-data.org/) v4 API 的 Web 应用，可查看欧洲主流联赛当前赛季的赛程与积分榜。

## 技术栈

- Next.js 16（App Router）+ React 19 + TypeScript
- Tailwind CSS 3
- vinext + Cloudflare Workers
- Cloudflare Workers KV：vinext 持久化 Data Cache
- Workers Cache API：vinext CDN Cache

## 功能概览

- 英超、西甲、德甲、意甲、法甲和欧冠赛事切换
- 当前赛季赛程、比分、状态、轮次或杯赛阶段
- 积分榜和常见球队中文名
- 浏览器端 2 分钟内存缓存
- 服务端 5 分钟 football-data.org fetch 缓存
- 不需要数据库或定时任务

## 安全与配额

- 浏览器只请求同源 `/api/competitions/[code]`，不会直接接触 football-data.org Token。
- `FOOTBALL_DATA_API_TOKEN` 只允许由带有 `server-only` 边界的服务端模块读取。
- Cloudflare 生产环境中的 Token 必须保存为 **Worker Secret**，不能写入源码、`wrangler.jsonc`、GitHub 普通变量或 `NEXT_PUBLIC_*` 环境变量。
- football-data.org 服务端 fetch 的 Data Cache 保持 5 分钟，并通过 Workers KV 在 Worker 实例之间持久化。
- 一个完整的服务端缓存未命中会并发请求赛事信息、赛程和积分榜三个不同端点，因此会消耗 3 次上游请求。

## 本地开发

### 1. 安装依赖

要求 Node.js 22 或更高版本：

```bash
npm ci
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

真实数据模式：

```bash
FOOTBALL_DATA_API_TOKEN=由你自己填写的_token
FOOTBALL_DATA_USE_MOCK=false
```

零配额 Mock/Fixture 模式：

```bash
FOOTBALL_DATA_API_TOKEN=
FOOTBALL_DATA_USE_MOCK=true
```

`.env.local` 已被 Git 忽略。不要把真实 Token 发送到聊天、写进配置文件或提交到仓库。

### 3. 启动开发服务

标准 Next.js：

```bash
npm run dev
```

Cloudflare/vinext 本地运行：

```bash
npm run dev:vinext
```

为保护 API 配额，普通开发和自动化检查应优先使用 `FOOTBALL_DATA_USE_MOCK=true`。

## 检查与构建

```bash
npm run lint
npm run typecheck
npm run build
npm run build:vinext
```

- `npm run build`：标准 Next.js 16 构建。
- `npm run build:vinext`：Cloudflare Workers/vinext 构建。
- CI 只开启 Mock 模式，不读取或注入真实 Token。

## Cloudflare 配置

### Workers KV

`wrangler.jsonc` 中的 `VINEXT_KV_CACHE` 用于 vinext Data Cache，当前已绑定已创建的生产 KV namespace。KV namespace ID 是资源标识符而不是访问密钥，可以随 Wrangler 配置提交；访问权限仍由 Cloudflare 账号和 Worker 绑定控制。`CF_VERSION_METADATA` 是 Workers Cache/CDN 缓存使用的版本元数据绑定，不需要另行创建远端资源。若需要在其他 Cloudflare 账号重新部署，应先创建新的 namespace 并替换对应 ID：

```bash
npx wrangler kv namespace create VINEXT_KV_CACHE
```

创建远端资源前应先确认当前登录的 Cloudflare 账号正确。

### Worker Secret

生产 Token 通过交互式命令设置：

```bash
npx wrangler secret put FOOTBALL_DATA_API_TOKEN
```

Token 应直接输入 Wrangler 提示框，不要粘贴到聊天或命令参数中。生产环境不要设置 `FOOTBALL_DATA_USE_MOCK=true`。

### 手动部署

Worker 名称固定为 `football-match-info`：

```bash
npm run deploy
```

首次部署后，Cloudflare 会返回对应的 `*.workers.dev` 地址，不需要预先把 Cloudflare 地址写进项目。

### GitHub 自动部署

开发改动和生产发布都使用 `to_cloudflare` 分支，不再合并到 `main`。生产发布流程为：

```text
to_cloudflare
  → 完成本地检查并取得用户的 commit / push 批准
  → 推送远端 to_cloudflare
  → Cloudflare Workers Builds 监控 to_cloudflare
  → 部署 production
```

Cloudflare Workers Builds 的 Production branch 设置为 `to_cloudflare`。Cloudflare Dashboard 中建议使用：

```text
Build command: npm run build:vinext
Deploy command: npx wrangler deploy
Root directory: /
Production branch: to_cloudflare
Non-production branch builds: disabled
```

`FOOTBALL_DATA_API_TOKEN` 是 Worker 运行时 Secret，不应作为普通构建环境变量注入。

## 目录结构

```text
src/
  app/
    page.tsx
    api/competitions/[code]/route.ts
  components/
  lib/
    football-data.ts         # 客户端安全的类型、常量和纯函数
    football-data.server.ts  # Token、上游请求、Mock fixture（server-only）
    team-i18n.ts
    match-stage-i18n.ts
public/
  league-logos/
vite.config.ts              # vinext + Cloudflare adapter
wrangler.jsonc              # Worker、KV 与 Workers Cache 配置
```

完整实施和回滚说明见 `docs/cloudflare-deployment-plan.md`。

## License

ISC
