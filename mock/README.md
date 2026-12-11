# 模拟后端（本地联调用，零依赖）

Studio 端没有 `keepone.win` 的登录态，所以**先用这个 mock 把界面跑通**，再切真服务。
它实现和真服务一样的路径、字段、错误码，数据是假的可预测值。

```bash
python3 mock/server.py            # http://127.0.0.1:8787
python3 mock/server.py --port 9000
```

前端把 `API_BASE` 指到 `http://127.0.0.1:8787/api/mt5`，`AI_ROUTE_URL` 指到
`http://127.0.0.1:8787/api/ai/hermes-route` 即可。已开 CORS（`*`），浏览器预览页可直接调。

## 行为约定（和真服务一致）

| 请求 | 结果 |
|---|---|
| `POST /api/mt5/test` `login=1515448353, server=FTMO-Demo, investor_password=<任意非 wrong>` | `200 ok:true`，rtt 随机 1800–9000ms，余额 97803.04 |
| 同上但 `investor_password=wrong` | `401 {ok:false, code:"bad_credentials"}` |
| 同上但 `server` 含 `bad` | `502 {ok:false, code:"server_unreachable"}` |
| 同上但 `investor_password` 含 `master` | `401 {ok:false, code:"readonly_required"}` |
| 同一 login 10 分钟内第 11 次 | `429 {ok:false, code:"rate_limited"}`（带 `Retry-After`） |
| `POST /api/mt5/bind` | 先按上面规则校验，成功回 `binding` + 账号快照 |
| `GET /api/mt5/binding` | 已绑定回 binding，否则 `binding:null` |
| `GET /api/mt5/state` | 未绑定 `404 not_bound`；已绑定回权益 + `risk_score/risk_level/...` |
| `POST /api/mt5/unbind` | `200 {ok:true, removed:[...]}` |
| `POST /api/ai/hermes-route` | `200 {ok:true, demo:true, agent, reply_text, [review_summary]}` |

未登录（没有任何 `kc_sso` cookie / `X-KC-SSO` 头）时，`/api/mt5/*` 与 `/api/ai/*` 返回
`401 {"error":{"message":"not signed in",...}}`——和真服务一致，方便前端先做登录态判断。

## 造风险三色

`GET /api/mt5/state?force_profile=red|purple|green`（mock 专用参数）直接返回对应分数，
用来截绿/紫/红三种状态的图。真服务没有这个参数。
