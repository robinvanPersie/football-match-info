# 欧洲足球赛程与积分榜

基于 `Next.js` + `football-data.org` 的简单展示站点，支持：

- 五大联赛：英超、西甲、德甲、意甲、法甲
- 欧冠
- 赛程列表
- 积分榜

## 快速开始

1. 安装依赖

```bash
npm install
```

2. 配置环境变量

复制 `.env.example` 为 `.env.local`，并填写 token：

```bash
FOOTBALL_DATA_API_TOKEN=your_api_token_here
```

3. 启动开发环境

```bash
npm run dev
```

访问 <http://localhost:3000>。
