# Studio 从这里开始（5 分钟）

1. 拿包（这个仓库就是包本身，根目录即内容）：
   ```bash
   git clone https://github.com/00001hk/keepone-mt5-assistant.git
   cd keepone-mt5-assistant
   ```
   备用下载：https://00001.hk/brand/docs/KeepOne-MT5-Assistant-Studio-Package.zip
2. 跑 mock：
   ```bash
   cd mt5-assistant && python3 mock/server.py     # http://127.0.0.1:8787
   ```
3. 前端改两个常量（`code/mt5AndHermesClient.ts`）：
   ```ts
   const API_BASE    = "http://127.0.0.1:8787/api/mt5";
   const AI_ROUTE_URL = "http://127.0.0.1:8787/api/ai/hermes-route";
   ```
   浏览器里调要 `credentials: "include"`（mock 随便什么 kc_sso 都算登录）。
4. 按 `docs/01-core-features.md` 与 `docs/02-studio-brief.md` 做界面；字段一律以
   `docs/api-contract.md` 为准。
5. 想截三色图：`GET /api/mt5/state?force_profile=green|purple|red`（只有 mock 有）。
6. 需要后端新字段 → 按 `docs/templates/studio-request.md` 开 Issue，拿到回复再写前端。

## 现在就能做的 / 先别做的

| 能做 | 先别做（后端给不出，见 `docs/backend-status.md`） |
|---|---|
| 三步绑定、错误码中文提示、首页两卡、风险三色、桌边哨兵、锁态、语言切换 | 逐笔持仓列表、真实识图填表、真实 AI 复盘结论、手机推送 |

## 三条红线（写进界面）

- 只提醒 · 不下单 · 不托管资金（不要出现"一键止损/自动平仓"类按钮或文案）。
- 演示数据必须标"演示"（接口返回 `demo:true` 时）。
- 不把 `kc_sso`、账号、密码、token 写进仓库或截图。
