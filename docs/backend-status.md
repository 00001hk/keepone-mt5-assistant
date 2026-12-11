# 后端现状（KeepOne 维护 · 2026-12-11 20:45 CST）

## 已上线（生产，真账号验过）

| 能力 | 状态 | 证据 |
|---|---|---|
| `POST /api/mt5/test` | ✅ keepone.win + 00001.hk | demo 1515448353 返回 `rtt_ms 3905`、`balance 97803.04` |
| `POST /api/mt5/bind` | ✅ | 落 `mt5_account(permission=readonly)`，密码写 600 文件 |
| `GET /api/mt5/binding` | ✅ | 未绑定 `binding:null` |
| `GET /api/mt5/state` | ✅ 含 `risk_score/risk_level/distance_to_drawdown_pct/single_trade_sl_limit/dynamic_tp_target` | 实测 `risk_score 0 / GREEN / 8.0` |
| `POST /api/mt5/unbind` | ✅ | 删行 + 删凭据文件，返回值 `removed[]` |
| 失败统一 `code` + `error_code` | ✅ | 错密码 `401 bad_credentials` 实测 |
| 限流 10 次/10 分钟/账号 | ✅ | 第 11 次 `429` |
| `POST /api/ai/hermes-route` | ⚠️ **演示实现**（`demo:true`） | 四个 action 都通，返回固定文案/示例复盘 |

真服务实现参考：`backend/mt5assist.py`（FastAPI，跑在 KeepOne 的 billing 进程里；
部署方式与凭据在 KeepOne 内部，不在本仓库）。

## 缺什么（Studio 现在要按"不可用"设计）

| 缺的能力 | 影响 | 预计 |
|---|---|---|
| ~~`state.positions[]` 逐笔明细~~ | ✅ **已可用**：`GET /api/mt5/state?detail=1` 返回 `positions.list[]`（20 秒最小间隔）；缓存窗口内仍为 `null` | 已上线 2026-12-11 |
| 真实 `OCR_BIND` 识图填表 | 上传截图暂时识别不出账号 | 需视觉模型通道，未排期 |
| 真实多 Hermes 复盘/对话（非 demo） | 首页对话与复盘是示例数据 | 未排期；先做界面 |
| 手机推送（FCM / APNs） | 只能打开 App 看状态，不能叫醒 | 等推送凭据 |
| 峰值权益（peak equity） | 回撤以"当前余额 vs 权益"估算，不跟踪历史峰值 | 随逐笔明细一起做 |

**Studio 应对**：以上四项在界面里做"锁态/演示"处理（磨砂层 + 锁图 + 一句说明），
并按 `docs/02-studio-brief.md` 的规范保留倒计时与语言切换，不要留空页。

## 上游状态（2026-12-11 21:45 更新，B 侧已修）

| 项 | 现状 |
|---|---|
| token 校验 | ✅ 已 fail-closed（读不到 token 直接 503；无/错 token 401，且不烧 login 配额） |
| 密码校验 | ✅ 现在真校验（之前会复用终端会话，等于没验），错密码 401 |
| 错服务器 | ✅ `502 server_unreachable`，11 秒内返回 |
| 限流 | ✅ login 10 次/10 分钟 + IP 20 次/10 分钟，429 带 `retry_after_sec` 与 `Retry-After` |
| 冷启动 | ⚠️ 首次仍需 6–13 秒（有 5 分钟保活），前端超时给 25 秒 |
| 逐笔持仓 | ✅ `/test` 响应已带 `positions.list[]`，A 侧已透传到 `state?detail=1` |
| `GET /api/mt5/state`（B 侧） | ❌ 未上线（A 侧已用 `/test` 自建，不再等它） |

## 变更与联调

走 `COLLAB.md` 的 Issue / PR 流程。需要新字段：先提 Issue，KeepOne 确认后写进
`docs/api-contract.md` 的变更记录，再实现。
