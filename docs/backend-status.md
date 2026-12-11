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
| `state.positions[]` 逐笔明细（ticket/symbol/side/lots/open/price/profit） | 风险哨兵无法显示持仓列表；只能显示笔数与浮盈合计 | 等上游（B 侧）`state` 接口，1–2 周 |
| 真实 `OCR_BIND` 识图填表 | 上传截图暂时识别不出账号 | 需视觉模型通道，未排期 |
| 真实多 Hermes 复盘/对话（非 demo） | 首页对话与复盘是示例数据 | 未排期；先做界面 |
| 手机推送（FCM / APNs） | 只能打开 App 看状态，不能叫醒 | 等推送凭据 |
| 峰值权益（peak equity） | 回撤以"当前余额 vs 权益"估算，不跟踪历史峰值 | 随逐笔明细一起做 |

**Studio 应对**：以上四项在界面里做"锁态/演示"处理（磨砂层 + 锁图 + 一句说明），
并按 `docs/02-studio-brief.md` 的规范保留倒计时与语言切换，不要留空页。

## 上游已知问题（KeepOne 已向 MT5 校验服务方发单）

1. 校验接口未强制 token（对方在修）；
2. 错服务器要挂到 100 秒以上才断（我们这边 25 秒兜底成 `timeout`）；
3. 限流按账号跨 IP 共享，429 缺 `retry_after_sec`；
4. 冷启动 4–10 秒。

这些都会表现为"偶发慢/偶发超时"，**不是前端 bug**；前端只要按错误码给中文原因即可。

## 变更与联调

走 `COLLAB.md` 的 Issue / PR 流程。需要新字段：先提 Issue，KeepOne 确认后写进
`docs/api-contract.md` 的变更记录，再实现。
