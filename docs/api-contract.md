# 接口契约（联调唯一依据）

改动顺序：**先改本文件 → 再改 mock → 再改前端/后端**。任何字段变动都要在这里留一行变更记录。

- 基础地址：生产 `https://keepone.win/api/mt5`（网页镜像 `https://00001.hk/api/mt5`），本地 `http://127.0.0.1:8787/api/mt5`
- 鉴权：`kc_sso` **Cookie**（浏览器 `credentials:"include"`）。移动端另可带 `X-KC-SSO` / `Authorization: Bearer`，
  但当前后端只认 Cookie —— **前端请统一用 `credentials:"include"`**。
- 未登录统一 `401 {"error":{"message":"not signed in","type":"invalid_request_error","code":"unauthorized"}}`
- 所有失败响应同时带 `code` 与 `error_code`（同值），前端任取其一即可。
- 时间：ISO-8601 UTC（`2026-12-11T12:41:28.409424+00:00`）。

---

## 1. `POST /api/mt5/test` — 联通校验（不写绑定）

请求：

```json
{ "login": "1515448353", "server": "FTMO-Demo", "investor_password": "******" }
```

> 字段名规范是 `investor_password`（只读密码）。后端兼容 `password`，但**新代码请用 `investor_password`**。

成功 `200`：

```json
{
  "ok": true,
  "rtt_ms": 3905,
  "server_time": "2026-12-11T11:07:23Z",
  "account": { "login": "1515448353", "server": "FTMO-Demo", "currency": "USD",
               "balance": 97803.04, "equity": 97803.04, "leverage": 100 },
  "positions": { "count": 0, "floating": 0 }
}
```

失败（`401` 凭据类 / `429` 限流 / `502` 上游不通 / `504` 超时）：

```json
{ "ok": false, "code": "bad_credentials", "error_code": "bad_credentials" }
```

- 上游冷启动 4–10 秒，**前端超时给 25 秒**（真服务上游上限 25 秒，B 侧硬超时 35 秒）。
- 同一账号 10 分钟内最多 10 次（跨设备共享），`429` 带 `Retry-After: 600`。

## 2. `POST /api/mt5/bind` — 确认绑定

请求同 `test`。成功 `200`：

```json
{
  "ok": true,
  "binding": { "login": "1515448353", "server": "FTMO-Demo", "kind": "demo",
               "permission": "readonly", "bound_at": "2026-12-11T12:41:28.409424+00:00",
               "balance": 97803.04, "equity": 97803.04, "currency": "USD" },
  "account": { "...": "同 test" },
  "positions": { "count": 0, "floating": 0 }
}
```

- **先校验再落库**：凭据不通过不会产生绑定；失败返回同 `test` 的错误码。
- 一个邮箱一个账号；重复绑定同一个 login 是幂等更新。

## 3. `GET /api/mt5/binding` — 读当前绑定

```json
{ "ok": true, "binding": null }
```

`binding` 结构同上一节；未绑定为 `null`（不是 404）。

## 4. `GET /api/mt5/state` — 权益与风险（服务端算分）

> `?detail=1`：强制拉一次上游，**返回逐笔持仓 `positions.list[]`**。
> 两次 detail 之间至少 20 秒（更频繁会退回缓存，结果里 `positions` 为 `null`），
> 因为上游配额是 per-login 的。默认（不带参数）走 90 秒缓存。

已绑定 `200`：

```json
{
  "ok": true, "stale": false,
  "login": "1515448353", "server": "FTMO-Demo", "currency": "USD",
  "balance": 97803.04, "equity": 97803.04, "floating": 0,
  "as_of": "2026-12-11T12:41:28.409424+00:00",
  "positions": null,
  "risk_score": 0, "risk_level": "GREEN",
  "distance_to_drawdown_pct": 8.0,
  "single_trade_sl_limit": 80.0,
  "dynamic_tp_target": 60.0,
  "drawdown_pct": 0.0
}
```

- 未绑定：`404 { "ok": false, "code": "not_bound" }` → 前端引导去绑定页。
- `stale: true` 表示这次没刷新成功（上游限流/超时/凭据缺失），数值是上次成功的结果，
  可继续展示但**不要显示"实时"字样**；`code` 会给原因（`rate_limited` / `no_credentials` / …）。
- `positions` 在 **90 秒缓存窗口内为 `null`**（省上游配额）；`?detail=1` 或缓存过期时返回对象：
  ```json
  { "count": 2, "floating": 41.5,
    "list": [ { "ticket": 139027441, "symbol": "XAUUSD", "side": "buy", "lots": 0.10,
                "open": 3412.50, "price": 3418.90, "profit": 64.00, "sl": 3404.20, "tp": 3424.00 } ] }
  ```
  前端拿到 `null` 时按"明细暂时未知"处理（显示占位或折叠），**不要渲染成"没有持仓"**。
- `positions.list` 来自上游，字段为 `ticket/symbol/side/lots/open/price/profit`，可能额外带 `sl/tp`；
  不要假设一定存在 `sl/tp`。
- 风险分口径（服务端，前端只显示，不要自己算）：
  - `loss_ratio = max(0,-floating) / single_trade_sl_limit`
  - `dd_ratio  = max(0,(balance-equity)/balance) / (8%/100)`
  - `risk_score = min(1, max(loss_ratio, dd_ratio)) * 100`，`risk_level` 绿 `<50` / 紫 `50–74` / 红 `≥75`
  - 阈值可用环境变量覆盖（`MT5_SL_LIMIT_USD` / `MT5_TP_TARGET_USD` / `MT5_DD_LIMIT_PCT`），前端不要硬编码数字，读响应里的 `single_trade_sl_limit` / `dynamic_tp_target`。

## 5. `POST /api/mt5/unbind` — 解绑

```json
{ "ok": true, "removed": ["1515448353"] }
```

删绑定行 + 删服务器上的凭据文件。前端解绑后清本地缓存并回到绑定页。

---

## 5.5 `GET /api/auth/session` — 登录态（前端拿 email，判断是否已登录）

```json
{ "authenticated": true, "user": { "email": "a@b.com", "session": "kc_sso" } }
```

未登录：`{ "authenticated": false, "user": null }`（200，不是 401）。
`POST /api/auth/logout` 只清 Cookie，返回 `{ok:true}`。
**`POST /api/auth/demo-login` 仅 mock 提供**，生产不存在也不得实现（等于认证绕过）。

## 6. `POST /api/ai/hermes-route` — 多 Hermes 路由（**当前是演示实现**）

```json
{ "action": "CHAT | OCR_BIND | DAILY_REVIEW | SENTINEL_ADVICE",
  "message": "……", "image_base64": "……", "context": { } }
```

应答统一带 `demo: true`、`rules_version: "demo-2026-12-11"`（真实编排接入后会变）：

```json
{ "ok": true, "demo": true, "rules_version": "demo-2026-12-11",
  "agent": "sentinel", "reply_text": "……" }
```

`DAILY_REVIEW` 额外给 `review_summary`：`trade_count / net_pnl / max_single_loss /
avg_hold_minutes / over_held / emotional_flags[] / tp_trail_count / tp_trail_note`。
`OCR_BIND` 目前 `extracted_credentials: null` —— 识图未接，前端要允许「识别失败 → 手动填」。

**前端义务**：`demo === true` 时界面必须标注"演示"，不得把演示复盘当成用户真实数据。

---

## 错误码表

| code | HTTP | 用户文案 | 前端动作 |
|---|---|---|---|
| `bad_credentials` | 401 | 账号、服务器或只读密码不正确 | 停在本页，高亮三个输入框 |
| `readonly_required` | 401 | 请填「只读（投资者）密码」，不是交易密码 | 展开"什么是只读密码"说明 |
| `server_unreachable` | 502 | 连不到这个服务器，检查服务器名 | 聚焦 server 字段 |
| `timeout` | 504 | 连接超时，稍后再试 | 允许立刻重试 |
| `rate_limited` | 429 | 尝试太频繁，请 10 分钟后再试 | 倒计时按钮，读 `Retry-After` |
| `account_disabled` | 401 | 该账户已被停用 | 提示联系经纪商 |
| `not_bound` | 404 | —（内部） | 跳绑定页 |
| `no_credentials` | 200 内 `code` | 凭据缺失，请重新绑定 | 跳绑定页 |
| `unauthorized` | 401 | 请先登录 | 跳登录 / 刷新 kc_sso |

## 可配置项（服务端环境变量，前端不要硬编码）

| 变量 | 默认 | 含义 |
|---|---|---|
| `MT5_SL_LIMIT_USD` | `80` | 单笔止损线（美元），`risk_score` 的第一路压力 |
| `MT5_TP_TARGET_USD` | `60` | 止盈提醒线（美元），只用于展示 |
| `MT5_TP_GIVEBACK` | `0.30` | 盈利回吐超过 30% 再提醒一次「利润在退」 |
| `MT5_DD_LIMIT_PCT` | `8` | 账户回撤红线（%），`risk_score` 的第二路压力 |

前端取值来源：`/api/mt5/state` 的 `single_trade_sl_limit` / `dynamic_tp_target` /
`distance_to_drawdown_pct` / `drawdown_pct`；mock 使用同一组默认值。

## 变更记录

- 2026-12-11 · 首版：五个 mt5 接口 + ai 演示路由；失败响应补 `error_code` 别名；`/state` 增加
  `risk_score/risk_level/distance_to_drawdown_pct/single_trade_sl_limit/dynamic_tp_target/drawdown_pct`。
- 2026-12-11 · 补「可配置项」一节（阈值默认值，前端读接口不要硬编码）。
- 2026-12-11 · `/state` 支持 `?detail=1` 返回 `positions.list[]`（20 秒最小间隔）；上游已给逐笔字段。
