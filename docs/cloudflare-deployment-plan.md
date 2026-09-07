# Football Match Info 部署到 Cloudflare Workers 的完整实施计划

> - 文档状态：实施中
> - 制定日期：2026-09-04
> - 最近更新：2026-09-07
> - 项目目录：`/Users/axu/Documents/code/football-match-info`
> - 目标平台：Cloudflare Workers + vinext
> - 生产入口：Cloudflare `*.workers.dev`
> - Cloudflare 生产分支：`to_cloudflare`；开发和生产发布均使用当前分支，不再合并到 `main`

## 1. 计划目标

将现有 Next.js 14 项目升级为可在 Cloudflare Workers 上稳定运行的 Next.js 16 + vinext 应用，并完成：

1. Next.js、React、ESLint 和 Node.js 工具链升级；
2. Cloudflare Workers + vinext 适配；
3. `FOOTBALL_DATA_API_TOKEN` 的 Cloudflare Secret 配置；
4. 保持当前缓存时长和 football-data.org 配额保护策略；
5. 本地 Wrangler 手动部署能力；
6. GitHub `to_cloudflare` → Cloudflare Workers Builds 的生产自动部署；
7. Mock/Fixture 模式下的部署前验证；
8. 正式发布后由用户手动完成真实 football-data.org 数据验证；
9. 回滚方案、运行监控和后续维护说明。

## 2. 已确认的决策

| 项目 | 已确认选择 |
|---|---|
| Cloudflare 架构 | Cloudflare Workers + vinext，保留 Next.js API Route |
| 实施范围 | Next.js 16 升级、Cloudflare 配置、缓存检查、CI/CD、正式部署和验证 |
| 部署方式 | 同时支持本地 Wrangler 手动部署和 GitHub 自动部署 |
| 环境数量 | 仅生产环境 |
| 域名 | 暂时只使用 Cloudflare `*.workers.dev` |
| 缓存时间 | 保持现有配置：浏览器内存缓存 2 分钟，上游 fetch 缓存 5 分钟 |
| 真实 API 验证 | 部署前使用 Mock/Fixture；正式发布后由用户手动验证真实数据 |
| 计划文件 | `docs/cloudflare-deployment-plan.md` |
| 包管理器 | 延续当前仓库的 `package-lock.json`，使用 npm |
| 当前实施分支 | `to_cloudflare`（本地分支，当前没有远端上游） |
| Cloudflare 生产分支 | `to_cloudflare`；该分支直接连接 Cloudflare Workers Builds，不再合并到 `main` |
| Cloudflare Worker 名称 | `football-match-info` |
| 实施分支策略 | 不创建新分支，直接在当前 `to_cloudflare` 分支本地实施；所有检查完成前不推送远端 |
| vinext Data Cache | 使用 Cloudflare Workers KV，binding 为 `VINEXT_KV_CACHE`；远端 namespace 仅在再次授权后创建 |
| vinext CDN Cache | 使用 Workers Cache API |
| 图片优化 | 不启用 Cloudflare Images；当前普通 `<img>` 保持不变 |

## 3. 尚未决定、实施时必须由用户提供的内容

以下内容不会在实施中擅自填写：

1. 当前 Cloudflare 账号对应的 `workers.dev` 子域；OAuth 账号已经确认，子域将在 Dashboard 配置或首次部署时确认。
2. `FOOTBALL_DATA_API_TOKEN` 的真实值，只能由用户通过 Wrangler 或 Cloudflare Dashboard 输入，不能写入源码、计划文档、GitHub 普通变量或 Wrangler 明文配置。

### 必须暂停并询问用户的决策门

出现以下任一情况时，实施必须暂停并把检测结果交给用户，不得擅自切换技术方案：

- `vinext check` 报告阻塞级兼容性问题；
- Next.js 官方 codemod 产生超出本计划范围的大面积业务代码改动；
- vinext 生成的缓存配置无法提供跨请求的持久化 Data Cache；
- Workers 免费套餐的 bundle 大小或 CPU 限制无法满足部署；
- 需要开通任何可能收费的 Cloudflare 产品；
- 需要改用 OpenNext、Pages、独立 API Worker、D1、Durable Objects 或付费 KV；
- 需要更改现有 2 分钟/5 分钟缓存时间；
- 需要开启非生产分支的 Preview 自动部署；
- 需要执行真实 football-data.org 自动化请求或浏览器真实数据测试。

## 4. 迁移开始前的项目基线

### 4.1 技术栈

开始实施时的主要版本：

- Next.js `14.2.35`；
- React / React DOM `18.3.1`；
- TypeScript `5.9.3`；
- ESLint `8.57.1`；
- Tailwind CSS `3.4.17`；
- GitHub Actions Node.js `20`；
- npm lockfile v3。

### 4.2 运行结构

应用由以下部分组成：

- 一个客户端首页：`src/app/page.tsx`；
- 一个动态 Next.js Route Handler：`src/app/api/competitions/[code]/route.ts`；
- football-data.org 服务端客户端：`src/lib/football-data.ts`；
- 本地 SVG 联赛图标和来自 football-data.org 的外部队徽；
- 无数据库、无文件写入、无 Node.js 原生扩展、无 WebSocket、无后台任务。

### 4.3 当前 Secret 状态

- Token 通过 `process.env.FOOTBALL_DATA_API_TOKEN` 在服务端读取；
- `.env*.local` 已被 `.gitignore` 忽略；
- 当前已跟踪文件和 Git 历史中未发现真实 `.env.local` 或 API Token 文件；
- GitHub Actions 使用 GitHub Secret 注入 Token，但生产部署后将改为 Cloudflare Worker Secret 提供运行时 Token。

## 5. 为什么一次缓存未命中会请求三次

这三次请求不是 Cloudflare 重复请求，而是项目主动调用 football-data.org 的三个不同 API 端点。

`src/app/api/competitions/[code]/route.ts` 中使用 `Promise.all` 并发调用：

1. `getCompetitionInfo(code)`：获取赛事正式名称和赛事徽标；
2. `getCompetitionMatches(code)`：获取当前赛季比赛列表；
3. `getCompetitionStandings(code)`：获取当前赛季积分榜。

它们分别请求：

```text
GET /v4/competitions/{code}
GET /v4/competitions/{code}/matches?season=...
GET /v4/competitions/{code}/standings?season=...
```

因此，在某个赛事代码对应的服务端缓存全部未命中时，一次 `/api/competitions/{code}` 调用最多会产生三次 football-data.org 上游请求。

### 5.1 当前缓存层级

项目当前有两层缓存：

#### 浏览器组件内存缓存

- 位置：`src/app/page.tsx`；
- 时长：2 分钟；
- 范围：当前浏览器标签页中的 React 组件实例；
- 页面刷新、关闭标签页或打开新浏览器后会丢失；
- 前端请求使用 `cache: "no-store"`，因此不能把它视为浏览器 HTTP 缓存或 Cloudflare CDN 缓存。

#### Next.js 服务端扩展 fetch 缓存

- 位置：`src/lib/football-data.ts`；
- 配置：`next: { revalidate: 300 }`；
- 时长：5 分钟；
- 三个上游 URL 分别缓存；
- 部署到 vinext 后，必须确认 Data Cache 适配器和所需 Cloudflare binding 已正确配置；
- 只有确认该缓存能跨 Worker 请求生效，才能认为它对 football-data.org 配额提供了可靠保护。

### 5.2 本次迁移的缓存决定

本次不改变业务定义：

```text
客户端内存缓存：120 秒
football-data.org 上游 fetch 缓存：300 秒
```

本次也不引入直播和非直播的差异化 TTL。

如果 vinext 无法原样支持 `next: { revalidate: 300 }`，实施必须停止并向用户说明可选方案，不能直接取消缓存或擅自添加付费服务。

## 6. 目标架构

```mermaid
flowchart LR
    U[用户浏览器] -->|GET 页面和静态资源| W[Cloudflare Worker / vinext]
    U -->|GET /api/competitions/:code| W
    W --> C[vinext Data Cache]
    C -->|缓存未命中| F[football-data.org v4]
    F -->|赛事信息| W
    F -->|比赛列表| W
    F -->|积分榜| W
    S[Cloudflare Worker Secret] -->|FOOTBALL_DATA_API_TOKEN| W
    G[GitHub to_cloudflare] -->|Push| B[Cloudflare Workers Builds]
    B -->|Build + Deploy| W
    L[本地 Wrangler] -->|手动部署/回滚| W
```

### 6.1 生产流量路径

1. 用户访问 `football-match-info.<ACCOUNT_SUBDOMAIN>.workers.dev`；
2. vinext Worker 返回首页和静态资源；
3. 客户端调用 `/api/competitions/PL`；
4. Worker 从 Cloudflare Secret 读取 Token；
5. 服务端 fetch 优先读取 300 秒 Data Cache；
6. 缓存未命中时，并发请求 football-data.org 的赛事信息、比赛和积分榜；
7. Worker 聚合为一个 JSON 响应；
8. 客户端在当前标签页内缓存聚合结果 120 秒。

## 7. 实施阶段

### 阶段 0：在当前分支建立迁移基线

#### 操作

1. 确认当前分支为 `to_cloudflare`；
2. 确认工作区没有用户未提交的修改；如存在修改，必须先向用户说明，不能覆盖或丢弃；
3. 记录当前 commit SHA，作为迁移起点和回滚基准；
4. 不创建新分支，直接在当前 `to_cloudflare` 分支本地实施；
5. 在所有检查完成且用户确认前，不执行 `git commit` 或 `git push`；获批推送 `to_cloudflare` 后，由该分支触发 Cloudflare Workers Builds 生产部署；
6. 记录升级前 `package.json`、`package-lock.json` 和 GitHub Actions 配置；
7. 安装依赖并执行现有检查：

```bash
npm ci
npm run lint
npm run build
```

#### 注意

- 构建不需要真实 football-data.org Token；
- 不启动浏览器；
- 不访问 `localhost:3000`；
- 不调用 football-data.org；
- 如果升级前基线已失败，应先记录失败，不能把原有失败混入迁移问题。

#### 完成标准

- 有明确的迁移起点 commit；
- 当前分支确认是 `to_cloudflare`；
- 所有迁移改动仍只存在于本地，没有提前推送；
- 升级前 lint/build 状态已记录。

### 阶段 1：升级 Next.js 16 和 React 19

#### 目标

让项目先在标准 Next.js 16 环境中通过检查，再接入 vinext。不得同时升级框架并接入 Cloudflare后才排查问题。

#### 操作顺序

1. 将本地和 CI Node.js 基线调整为 22.x；
2. 使用官方 Next.js codemod 执行升级检查；
3. 升级：
   - `next` 到最新稳定的 16.x；
   - `react`、`react-dom` 到与该 Next.js 版本兼容的 19.x；
   - `@types/react`、`@types/react-dom`；
   - `eslint-config-next`；
4. 保持 TypeScript 5.9，除非依赖解析明确要求调整；
5. 保持 Tailwind CSS 3，不在本次迁移中升级 Tailwind 4；
6. 更新 `package-lock.json`；
7. 检查 Next.js 16 构建。

参考命令，实际执行前先查看 codemod diff：

```bash
npx @next/codemod@canary upgrade latest
npm install
```

#### 必须检查的源代码改动

动态 Route Handler 的 `params` 要改为异步读取：

```ts
type RouteContext = {
  params: Promise<{
    code: string;
  }>;
};

export async function GET(_req: Request, { params }: RouteContext) {
  const { code: rawCode } = await params;
  const code = rawCode.toUpperCase();
  // ...
}
```

#### 强制建立服务端 Secret 边界

当前客户端页面会从 `src/lib/football-data.ts` 导入类型、赛事常量和赛季函数，而同一个模块也包含读取 `process.env.FOOTBALL_DATA_API_TOKEN` 的服务端实现。Next.js 默认不会把没有 `NEXT_PUBLIC_` 前缀的变量值内联到客户端，但为了不给 vinext、tree-shaking 或后续重构留下误用空间，本次迁移必须拆分模块：

```text
src/lib/football-data.ts         # 只保留可安全进入客户端 bundle 的类型、常量和纯函数
src/lib/football-data.server.ts  # Token、football-data.org fetch 和服务端聚合逻辑
```

`football-data.server.ts` 顶部必须添加：

```ts
import "server-only";
```

约束如下：

1. 客户端组件只能导入 `football-data.ts`；
2. Route Handler 才能导入 `football-data.server.ts`；
3. `FOOTBALL_DATA_API_TOKEN` 不得添加 `NEXT_PUBLIC_` 前缀；
4. 真实 Token 不得作为 Next.js/vinext build-time 环境变量注入；
5. 使用受控的假 Token 标记执行生产构建，并扫描生成产物，确认该标记不在浏览器 JS、HTML、source map 或静态资源中；
6. 检查 Route Handler 响应、错误信息和 Worker 日志，确认不输出请求头或 Token；
7. Cloudflare Wrangler 配置只声明 Secret 名称，不保存 Secret 值。

如果 `server-only` 在当前 vinext 版本中存在兼容性问题，必须暂停并提交替代隔离方案，不能直接移除服务端边界。

#### ESLint 迁移

Next.js 16 已移除 `next lint`。计划修改：

```json
{
  "scripts": {
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  }
}
```

将旧 `.eslintrc.json` 迁移到 ESLint Flat Config。迁移只保持现有 Next.js 推荐规则，不在本次工作中引入新的风格规则或全仓格式化。

#### 验证

```bash
npm run lint
npm run typecheck
npm run build
```

#### 完成标准

- 标准 Next.js 16 build 成功；
- lint 和 typecheck 成功；
- 页面业务结构和 API JSON 结构没有主动变化；
- 没有访问真实 football-data.org。

### 阶段 2：增加明确的 Mock/Fixture 模式

#### 目标

在不消耗 football-data.org 配额的情况下验证 Route Handler、vinext Worker 和部署产物。

#### 计划改动

1. 复用项目中现有但尚未接入 Route Handler 的：
   - `getMockMatches`；
   - `getMockStandings`；
2. 增加只在服务端读取的开关：

```text
FOOTBALL_DATA_USE_MOCK=true
```

3. 当 Mock 模式开启时：
   - 不读取真实 Token；
   - 不执行任何 football-data.org fetch；
   - 返回与真实 API 相同的 JSON 结构；
   - 设置 `isMockData: true`；
4. Mock 模式默认关闭；
5. 生产 Worker 不配置该变量，或明确配置为 `false`；
6. `.env.example` 增加变量说明，但不能包含真实 Secret。

#### 安全要求

- 判断逻辑必须完全在 Route Handler 服务端执行；
- 不使用 `NEXT_PUBLIC_` 前缀；
- Mock 模式下增加自动化断言，确保 football-data.org fetch 没有发生；
- 生产部署前检查 `FOOTBALL_DATA_USE_MOCK` 不为 `true`。

#### 验证

至少验证：

```text
/api/competitions/PL -> 200 + isMockData=true
/api/competitions/CL -> 200 + isMockData=true
/api/competitions/INVALID -> 400
```

#### 完成标准

- Mock 请求不会消耗 API 配额；
- 联赛和欧冠的比赛/积分榜结构均可返回；
- 无 Token 时 Mock 模式仍可工作；
- Mock 关闭且无 Token 时仍返回明确错误。

### 阶段 3：运行 vinext 兼容性检查

#### 操作

在 Next.js 16 升级完成后运行：

```bash
npx vinext check
```

#### 预期重点

检查以下项目：

- App Router；
- Route Handler；
- `next/server` 和 `NextResponse`；
- `next: { revalidate: 300 }` 扩展 fetch；
- `process.env`；
- Tailwind/PostCSS 配置；
- TypeScript path alias `@/*`；
- 外部 `<img>`；
- 客户端组件中的浏览器 API；
- 产物中是否包含不支持的 Node.js 模块。

#### 决策规则

- 无阻塞问题：进入阶段 4；
- 只有可明确修复的警告：先提交报告和修复方案，再实施修复；
- 存在 vinext 未支持的能力：暂停，不自动改用 OpenNext。

#### 完成标准

- `vinext check` 报告已保存到实施记录；
- 所有阻塞项均已解决或由用户批准处理方式。

### 阶段 4：初始化 vinext Cloudflare 配置

#### 操作

执行非交互式 Cloudflare 平台初始化：

```bash
npx vinext init --platform=cloudflare
```

初始化后审查所有改动，不直接接受未知配置。

#### 预期生成或修改的文件

具体以当前 vinext 生成结果为准，通常包括：

- `package.json`；
- `package-lock.json`；
- `vite.config.ts`；
- `wrangler.jsonc`；
- 可能被重命名的 CommonJS PostCSS 配置；
- vinext 开发、构建和启动脚本。

#### Wrangler 配置审查项

必须检查：

1. Worker 名称固定为 `football-match-info`；
2. `workers_dev` 保持开启；
3. 不配置自定义域名；
4. compatibility date 是实施当天生成并固定的日期；
5. Node.js compatibility 已开启；
6. 静态资源 binding 正确；
7. vinext Data Cache 所需 binding 正确；
8. `FOOTBALL_DATA_API_TOKEN` 被声明为 required secret，但没有明文值；
9. 没有添加 D1、R2、Durable Objects、Queues 等不需要的资源；
10. 没有自动启用付费功能；
11. 只有生产配置，不新增 staging/preview environment。

#### 保留双构建路径

迁移初期保留：

```text
npm run dev           # 标准 Next.js 开发
npm run build         # 标准 Next.js 构建
npm run dev:vinext    # vinext 开发
npm run build:vinext  # vinext 生产构建
```

在本次迁移验证完成前，不删除标准 Next.js 构建路径，便于定位问题来自业务代码还是 vinext 适配。

#### 完成标准

- `npm run build:vinext` 成功；
- Wrangler 配置不存在明文 Secret；
- Worker 产物满足 Cloudflare 限制；
- 标准 Next.js build 仍然成功。

### 阶段 5：验证 5 分钟服务端缓存

#### 目标

确认 `next: { revalidate: 300 }` 在 vinext Cloudflare 产物中有持久化、跨请求缓存能力，而不是只存在于单个 Worker isolate 内存中。

#### 无真实 API 的验证方式

使用可计数的本地 Mock fetch 或 Fixture adapter：

1. 第一次请求 `/api/competitions/PL`；
2. 记录三个模拟上游端点各执行一次；
3. 在 300 秒内重复请求；
4. 确认模拟上游调用计数不增加；
5. 使用新的 HTTP 客户端会话再次请求，确认不是浏览器内存缓存造成的假象；
6. 验证不同赛事代码使用不同缓存键；
7. 验证 300 秒后允许重新验证。

#### 不能满足时的处理

如果 `next.revalidate` 没有得到可靠的分布式缓存：

- 不得直接上线；
- 不得把 Token 暴露给客户端；
- 不得擅自购买 KV 或其他产品；
- 应向用户报告以下可选项及成本：
  1. 配置 vinext 推荐的 KV/Data Cache adapter；
  2. 使用 Cloudflare Cache API 缓存聚合响应；
  3. 保持当前行为并接受更多 API 配额消耗；
  4. 调整架构为独立 API Worker。

#### 完成标准

- 300 秒缓存行为有可重复验证结果；
- 缓存键包含赛事和请求 URL；
- 错误响应不会覆盖正常缓存；
- 没有修改用户确认的缓存时间。

### 阶段 6：静态检查和无配额本地验证

#### 检查命令

```bash
npm ci
npm run lint
npm run typecheck
npm run build
npx vinext check
npm run build:vinext
```

#### Wrangler 本地验证

只在 Mock 模式下运行 vinext/Worker 本地环境。验证方式优先使用命令行 HTTP 请求，不默认打开浏览器。

验证项目：

- 首页返回 200；
- JS/CSS 和本地 SVG 静态资源返回 200；
- PL 和 CL Mock API 返回 200；
- 不支持的赛事代码返回 400；
- Mock 关闭且无 Token 时返回预期错误；
- 响应中不存在 API Token；
- Worker 日志中不存在 API Token；
- 请求日志确认没有访问 `api.football-data.org`；
- 构建产物大小符合 Workers 套餐限制。

#### 明确禁止

- 不在本阶段使用真实 Token；
- 不请求真实 football-data.org；
- 不把运行中的 dev server 当成允许浏览器访问的授权；
- 不通过浏览器反复刷新真实数据页面。

### 阶段 7：更新 GitHub Actions CI

#### CI 职责

GitHub Actions 只负责代码质量和可部署性检查，不负责生产部署。生产部署由 Cloudflare Workers Builds 完成，避免两套系统重复发布同一个 Worker。

#### 计划修改

将 `.github/workflows/ci.yml` 调整为：

1. Node.js 22.x；
2. `npm ci`；
3. `npm run lint`；
4. `npm run typecheck`；
5. `npm run build`；
6. `npx vinext check`；
7. `npm run build:vinext`；
8. 不注入真实 `FOOTBALL_DATA_API_TOKEN`；
9. 如构建确实需要环境变量，只启用 Mock 模式，不访问上游 API。

#### Secret 迁移原则

现有 GitHub Actions 中的 `FOOTBALL_DATA_API_TOKEN` 不应继续用于普通 lint/build。是否删除 GitHub Secret 由用户在确认其他工作流不再使用后手动决定，实施不能擅自删除远端 Secret。

#### 完成标准

- GitHub Actions 所覆盖分支的 CI 均不调用 football-data.org；
- CI 不拥有生产运行时 Token；
- CI 同时验证 Next.js 和 vinext build。

### 阶段 8：创建 Cloudflare Worker 和配置 Secret

#### 已确认 Worker 名称

```text
WORKER_NAME=football-match-info
```

该名称必须同时用于 `wrangler.jsonc`、Cloudflare Dashboard 和 Workers Builds 配置。

#### 本地 Wrangler 登录

由用户授权：

```bash
npx wrangler login
npx wrangler whoami
```

#### 创建/首次部署顺序

1. 使用 Mock 配置构建产物；
2. 先执行 dry-run，检查 bundle 和配置；
3. 创建名称与 `wrangler.jsonc` 完全相同的 Worker；
4. 不绑定自定义域名；
5. 确认 `workers.dev` 可用；
6. 配置生产 Secret：

```bash
npx wrangler secret put FOOTBALL_DATA_API_TOKEN
```

Token 由用户在 Wrangler 交互提示中输入，不能通过聊天消息或命令参数明文传递。

#### Secret 验证

- Wrangler/Dashboard 能显示 Secret 名称；
- Secret 值不可回读；
- 源码、Git diff、构建日志没有 Secret 值；
- Worker 运行时能通过服务端环境读取变量；
- `FOOTBALL_DATA_USE_MOCK` 在生产环境中未开启。

#### 完成标准

- Worker 已存在；
- Secret 已配置；
- 生产 Worker 名称和 Wrangler 名称一致；
- 未产生真实 API 自动化请求。

### 阶段 9：配置 Cloudflare Workers Builds GitHub 自动部署

#### 目标配置

- Git 提供商：GitHub；
- 仓库：`robinvanPersie/football-match-info`；
- Root directory：仓库根目录；
- Production branch：`to_cloudflare`；
- Non-production branch builds：关闭；
- Worker 名称：必须与 `wrangler.jsonc` 的 `name` 一致；
- 构建使用 npm lockfile。

#### 推荐命令配置

Cloudflare Workers Builds 的 Build 和 Deploy 分为两步：

```text
Build command: npm run build:vinext
Deploy command: npx wrangler deploy
Root directory: /
Production branch: to_cloudflare
```

`npm run build:vinext` 会生成 `dist/server/wrangler.json` 及 Wrangler 的部署重定向配置；随后从仓库根目录执行 `npx wrangler deploy` 会使用该生成配置。该路径已在本地通过 Wrangler `--dry-run` 验证。不要把 `npm run deploy` 用作 Workers Builds 的 Deploy command，否则会重复构建。

#### 生产 Secret

`FOOTBALL_DATA_API_TOKEN` 是 Worker 运行时 Secret，不作为普通 Git build environment variable 写入。Cloudflare 连接构建系统所需的部署凭据由 Workers Builds 管理。

#### 首次自动部署

1. 先保证本地手动 dry-run 成功；
2. 在当前 `to_cloudflare` 分支完成全部本地检查；
3. 向用户展示最终 diff、检查结果和拟提交内容；
4. 只有用户明确批准后，才在当前 `to_cloudflare` 分支执行 commit 和 push；
5. Cloudflare Workers Builds 随远端 `to_cloudflare` 的更新自动执行 build/deploy；
6. 检查 Cloudflare build 和 deploy 日志；
7. GitHub Actions 同样监听 `to_cloudflare`，执行 Mock 模式检查但不执行部署；
8. 不在自动流程中请求真实 football-data.org。

#### 完成标准

- Cloudflare Workers Builds 的 Production branch 明确设置为 `to_cloudflare`；
- 不再需要把 `to_cloudflare` 合并到 `main`；
- 经用户确认并推送 `to_cloudflare` 后，只触发一次生产部署；
- GitHub Actions 不重复执行部署；
- Cloudflare build 和 deploy 均成功，并生成稳定的 `workers.dev` URL。

### 阶段 10：正式发布和用户手动真实数据验证

根据已确认决策，自动化过程不执行真实 football-data.org 冒烟测试。

#### 发布前自动检查

- 生产构建成功；
- Worker Secret 已配置；
- Mock 模式关闭；
- Worker URL 已生成；
- Cloudflare 日志流已准备；
- 上一个可回滚版本已记录。

#### 用户手动验证步骤

用户在正式发布后自行访问 `workers.dev` URL，并只进行受控验证：

1. 首次打开首页，默认英超应触发最多 3 次上游请求；
2. 确认联赛信息、比赛和积分榜均可展示；
3. 切换到欧冠，预计再触发最多 3 次上游请求；
4. 在 2 分钟内来回切换已加载赛事，前端应直接使用内存缓存；
5. 在 5 分钟内刷新同一赛事，服务端应优先使用 Data Cache；
6. 不连续刷新，不遍历所有联赛做压力测试；
7. 如出现 401、403、429 或 5xx，立即停止刷新并查看 Worker 日志。

#### 用户需要反馈的信息

如果验证失败，只反馈以下脱敏信息：

- HTTP 状态码；
- 页面错误文案；
- Cloudflare request/ray 标识；
- Worker 日志中的脱敏错误；
- 发生时间；
- 赛事代码。

不得复制 Token 或带 Token 的请求头。

## 8. 文件变更清单

预计涉及：

| 文件 | 计划改动 |
|---|---|
| `package.json` | Next/React/vinext/ESLint 依赖和脚本 |
| `package-lock.json` | 锁定迁移后的依赖 |
| `.github/workflows/ci.yml` | Node 22、lint、typecheck、双 build，无真实 Token |
| `.eslintrc.json` | 迁移后删除或停止使用 |
| `eslint.config.mjs` | 新增 ESLint Flat Config |
| `src/app/api/competitions/[code]/route.ts` | 异步 params、Mock 模式、安全错误处理 |
| `src/lib/football-data.ts` | 只保留客户端安全的共享类型、常量和纯函数 |
| `src/lib/football-data.server.ts` | 新增服务端专用 Token、上游 fetch、300 秒缓存和 Mock 逻辑，并添加 `server-only` 边界 |
| `.env.example` | 增加 Mock 开关说明 |
| `README.md` | 增加 Cloudflare 本地、构建、部署和 Secret 文档 |
| `vite.config.ts` | 由 vinext 初始化生成并审查 |
| `wrangler.jsonc` | Worker、compatibility、assets、cache、required secret 配置 |
| `postcss.config.*` | vinext 初始化如需 ESM/CJS 兼容则重命名 |
| `docs/cloudflare-deployment-plan.md` | 本计划文档 |

如果 `vinext init` 生成其他文件，必须逐项说明用途，不得无审查提交。

## 9. 提交与评审计划

建议拆分为可回滚的小提交：

1. `docs: add Cloudflare deployment plan`
2. `chore: upgrade to Next.js 16 and React 19`
3. `chore: migrate lint configuration`
4. `fix: update async route handler params`
5. `feat: add quota-safe mock data mode`
6. `chore: initialize vinext for Cloudflare Workers`
7. `test: verify vinext cache and mock routes`
8. `ci: validate Next.js and vinext builds`
9. `docs: document Cloudflare deployment workflow`

提交信息可以根据实际 diff 合并，但不建议把所有迁移内容压成一个不可审查的大提交。

## 10. 验收标准

### 代码质量

- [ ] `npm ci` 成功；
- [ ] `npm run lint` 成功；
- [ ] `npm run typecheck` 成功；
- [ ] `npm run build` 成功；
- [ ] `npx vinext check` 无阻塞项；
- [ ] `npm run build:vinext` 成功。

### 功能

- [ ] 首页和静态资源可由 Worker 返回；
- [ ] PL Mock API 正常；
- [ ] CL Mock API 正常；
- [ ] 非法赛事代码返回 400；
- [ ] 无 Token 且 Mock 关闭时返回明确错误；
- [ ] API JSON 结构与迁移前一致；
- [ ] 中文队名、赛事徽标和积分榜逻辑保持不变。

### 配额保护

- [ ] Mock 验证不会访问 football-data.org；
- [ ] 客户端缓存仍为 120 秒；
- [ ] 上游 fetch 缓存仍为 300 秒；
- [ ] 300 秒 Data Cache 在 vinext/Workers 环境中经过验证；
- [ ] CI 和自动部署不消耗 football-data.org 配额；
- [ ] 真实验证只由用户在发布后手动执行。

### 安全

- [ ] Token 仅存在于 Cloudflare Worker Secret；
- [ ] Git diff 和历史新增提交没有 Token；
- [ ] Worker 日志不输出 Token；
- [ ] 客户端代码不导入 `football-data.server.ts`；
- [ ] `football-data.server.ts` 使用 `import "server-only"`；
- [ ] 使用假 Token 标记构建后，客户端 bundle、HTML、source map 和静态资源中均不存在该标记；
- [ ] 客户端 bundle 不包含真实 Token；
- [ ] `wrangler.jsonc` 不包含 Token 明文；
- [ ] 生产环境未开启 Mock。

### 部署

- [ ] 本地 Wrangler dry-run 成功；
- [ ] 本地手动部署路径可用；
- [ ] Cloudflare Workers Builds Production branch 已设置为 `to_cloudflare`，自动部署可用；
- [ ] 只有一个生产环境；
- [ ] 使用 `workers.dev` URL；
- [ ] Worker 名称与 Wrangler 配置一致；
- [ ] 回滚版本已记录。

## 11. 回滚计划

### 代码回滚

- 推送前：所有改动都在本地当前 `to_cloudflare` 上；如需丢弃或撤销改动，必须先展示 diff 并取得用户确认；
- 推送后：创建 revert commit，不重写远端 Production branch 历史；
- 不使用未经用户确认的 `git reset --hard`、`git restore`、强制 checkout 或 force push；
- 因为不创建实施分支，必须将“最终检查完成后再 push”作为主要的上线保护措施。

### Cloudflare 部署回滚

出现生产问题时：

1. 停止用户继续刷新真实数据；
2. 记录当前失败 deployment/version ID；
3. 通过 Cloudflare Dashboard 或 Wrangler 回滚到上一成功版本；
4. 如回滚命令或目标版本不明确，先询问用户；
5. 优先通过 Cloudflare 版本回滚恢复服务；如需代码修复，则在用户确认后向 `to_cloudflare` 提交 revert/fix，由 Workers Builds 重新部署；
6. 确认 Token Secret 未被删除或覆盖。

### Secret 泄露处置

如果 Token 可能泄露：

1. 立即停止部署和日志分享；
2. 在 football-data.org 旋转/重建 Token；
3. 更新 Cloudflare Worker Secret；
4. 检查 Git 历史和构建日志；
5. 不仅仅删除当前文件，必须确认历史中不存在旧值。

## 12. 运行监控和维护

### 发布当天

关注：

- Worker 4xx/5xx；
- football-data.org 401/403/429；
- Worker CPU 超限；
- bundle 或部署失败；
- 缓存未命中率异常；
- 同一赛事在 5 分钟内重复触发三次上游请求。

### 后续维护

- 定期升级 Next.js 16.x 安全补丁；
- 定期升级 vinext，但每次升级先运行 `vinext check`；
- compatibility date 单独升级并单独验证；
- 不自动升级到 Next.js 17；
- 不自动启用 Cloudflare 付费能力；
- 只有 football-data.org 配额压力实际出现时，才讨论更长 TTL、聚合缓存或 Rate Limiting。

## 13. 风险清单

| 风险 | 可能性 | 影响 | 处理方式 |
|---|---:|---:|---|
| vinext 仍处于 beta，存在兼容性缺口 | 中 | 高 | Next.js 16 后先运行 `vinext check`，阻塞时暂停询问 |
| Next.js 14 → 16 跨两个主版本 | 中 | 中 | 分阶段升级，先通过标准 Next build |
| Data Cache 未持久化导致配额消耗 | 中 | 高 | Mock 计数测试和跨请求缓存验证 |
| 自动部署与 GitHub Actions 重复部署 | 低 | 中 | GitHub Actions 仅检查，Workers Builds 唯一负责部署 |
| Worker 名称不一致导致 Build 失败 | 低 | 中 | 全部配置固定使用 `football-match-info` |
| 直接在 `to_cloudflare` 工作时误 push 中间状态 | 中 | 高 | 完成全部检查并获得用户确认前禁止 push |
| Token 被放进普通环境变量或日志 | 低 | 高 | 仅使用 Worker Secret，增加脱敏检查 |
| Mock 误开到生产 | 低 | 高 | 部署前断言，生产不配置 Mock 开关 |
| 免费套餐 CPU/bundle 限制 | 中 | 中 | dry-run 和真实产物检查，超限时暂停询问 |
| football-data.org 返回 429 | 中 | 中 | 停止刷新、确认缓存、检查请求数量，不自动重试轰炸 |
| 外部队徽 URL 不可用 | 中 | 低 | 保留现有占位和普通 `<img>` 行为，不阻塞部署 |

## 14. 不在本次范围内

除非用户另行确认，本次不做：

- 自定义域名；
- Preview/Staging 环境；
- Cloudflare Pages；
- 独立 API Worker；
- D1 数据库；
- Durable Objects；
- R2；
- Queues；
- Cron Triggers；
- 自动抓取或轮询赛程；
- 修改现有缓存时间；
- Tailwind CSS 4 升级；
- 页面 UI 重构；
- football-data.org 套餐变更；
- 自动执行真实数据浏览器测试；
- 任何付费 Cloudflare 能力。

## 15. 官方资料基准

本计划依据 2026-09-04 可用的官方资料制定。实施时需要再次核对命令和兼容性，因为 vinext 仍处于 beta：

- Cloudflare Next.js Workers 指南：<https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/>
- Cloudflare Pages Next.js 说明：<https://developers.cloudflare.com/pages/framework-guides/nextjs/>
- Cloudflare Workers Builds：<https://developers.cloudflare.com/workers/ci-cd/builds/>
- Cloudflare GitHub 集成：<https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/>
- Cloudflare Secrets：<https://developers.cloudflare.com/workers/configuration/secrets/>
- Next.js 16 升级指南：<https://nextjs.org/docs/app/guides/upgrading/version-16>
- vinext npm/迁移说明：<https://www.npmjs.com/package/vinext>

## 16. 当前实施进度（2026-09-07）

已完成的本地工作：

- [x] 当前分支确认为 `to_cloudflare`，未创建新分支；
- [x] 完成 Next.js 16、React 19、ESLint 9、vinext 和 Cloudflare 工具链配置；
- [x] `vinext check` 报告 100% compatible；
- [x] `npm run lint` 与 `npm run typecheck` 通过；
- [x] Next.js 16 Webpack 生产构建通过；默认 Turbopack 构建在当前 Codex 沙箱中因内部回环端口权限被阻止，需由 GitHub CI 或普通本机环境最终确认；
- [x] `npm run build:vinext` 通过；
- [x] Mock 模式下 PL、CL 返回 200 且 `isMockData=true`，非法赛事代码返回 400；
- [x] 使用假 Token 标记分别构建 Next.js 与 vinext，扫描构建产物均未发现标记；
- [x] `vinext-cloudflare deploy --dry-run` 与 `wrangler deploy --dry-run` 通过；当前上传包约 782 KiB，gzip 约 233 KiB；
- [x] 未打开本地浏览器，未请求真实 football-data.org；已完成 Cloudflare OAuth 登录、创建 KV、创建 Worker 资源并设置 Worker Secret；应用代码尚未正式部署，尚未推送或合并。

仍需用户明确批准后执行：

- [x] 完成 Wrangler OAuth 登录并确认唯一 Cloudflare 账号；
- [ ] 确认该账号的 `workers.dev` 子域；
- [x] 创建生产 KV namespace，并将真实 ID 写入 `wrangler.jsonc`；
- [x] 由用户在交互式终端设置 `FOOTBALL_DATA_API_TOKEN` Worker Secret，并验证 Secret 名称存在；
- [x] Cloudflare 已创建 `football-match-info` Worker 资源；
- [ ] 配置 Cloudflare Workers Builds 的生产分支为 `to_cloudflare`；
- [x] GitHub Actions CI 已同步改为监听 `to_cloudflare`；
- [ ] 配置 Cloudflare Workers Builds 的 GitHub 仓库和 `to_cloudflare` Production branch；
- [ ] 用户批准后 commit/push 当前分支；
- [ ] 用户批准后首次部署应用代码；
- [ ] 部署后的用户手动真实数据验证。

## 17. 实施启动前检查表

开始修改代码前必须确认：

- [x] Worker 名称已确认：`football-match-info`；
- [ ] Cloudflare 账号已有可用 `workers.dev` 子域；需要在 Dashboard 或首次应用部署时确认；
- [x] 用户已完成 Wrangler OAuth 登录；
- [ ] 用户持有有效 football-data.org Token，但不通过聊天发送；
- [x] 用户已确认不创建新分支，直接在当前 `to_cloudflare` 分支操作；
- [ ] 用户已理解所有检查完成前不应 push 当前 `to_cloudflare`；
- [ ] npm registry 网络可用；
- [x] 当前分支已识别为本地 `to_cloudflare`，起点 commit 为 `2a08b06`；
- [x] Cloudflare Production branch 已确认为 `to_cloudflare`；不再合并到 `main`；
- [x] GitHub Actions CI 已确认同步监听 `to_cloudflare`；
- [ ] 实施期间不自动访问真实 API；
- [ ] 所有阻塞决策门已被理解。
