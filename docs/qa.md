# Studio 问答（本轮答复 · 2026-12-11）

> 这里是 Studio ↔ 后端的往返记录。Studio 提问请在本文件末尾追加 `## Q（Studio · 日期）`，
> 后端答复写在下面；接口细节永远以 `docs/api-contract.md` 为准。

## Q1（Studio · 2026-12-11）
1. 优先新增或调整哪部分功能/界面？
2. 推送到哪个 `studio/<功能名>` 分支？
3. （附）联调环境需要填 `MT5_SL_LIMIT_USD / MT5_TP_TARGET_USD / MT5_TP_GIVEBACK / MT5_DD_LIMIT_PCT` 的值。

## A1（后端 · 2026-12-11）

### 三个环境变量按这组填（与 mock 完全一致）

| 变量 | 值 | 含义 |
|---|---|---|
| `MT5_SL_LIMIT_USD` | `80` | 单笔止损线（美元） |
| `MT5_TP_TARGET_USD` | `60` | 止盈提醒线（美元） |
| `MT5_TP_GIVEBACK` | `0.30` | 盈利回吐 30% 再提醒一次 |
| `MT5_DD_LIMIT_PCT` | `8` | 账户回撤红线（%） |

**界面上不要写死 80/60/8**：读 `/api/mt5/state` 返回的
`single_trade_sl_limit` / `dynamic_tp_target` / `distance_to_drawdown_pct`。

### 本轮分支：`studio/ui-round1`

```bash
git checkout -b studio/ui-round1 origin/main
# 只改 code/ mock/ images/
git push origin studio/ui-round1      # 然后开 PR 到 main，不要自行合并
```

下一轮再按功能切（`studio/ui-sentinel`、`studio/ui-review`）；本轮一个分支，便于后端一次回归。

### 优先级（1 做完就可以先回推一版）

1. **首页骨架**（M3 白底）+ 顶部栏 + 「已绑定账号」一行 + 只有两张入口卡（风险哨兵 / AI 日志复盘）
2. **三步绑定页**：填账号 → `POST /api/mt5/test` → `POST /api/mt5/bind`；
   六个错误码各自的中文文案与输入框定位（见 api-contract 错误码表）
3. **风险哨兵页**：服务端分数 → 绿/紫/红；第二人称文案；
   红色必须手动「我已知晓」才停；桌边哨兵模式（常亮/亮度 15%/黑底大字，退出恢复）
4. **锁态**：逐笔持仓、真实识图、真实复盘、推送四块 → 磨砂层 + 锁图 + 一句说明，不留空页
5. **AI 日志复盘页**：上半屏结论可读（`demo:true` 必须标"演示"），下半屏逐笔时间线锁住
6. **会员套餐页**（月付/年付 + 功能矩阵）：本轮可最后做，或放到 round2

### 交付要求

- PR 描述带 **390×844 与 1440 各一张截图**，注明动了哪些文件；
- 需要新字段/接口 → **先开 Issue**（模板 `docs/templates/studio-request.md`），别先做；
- `demo:true` 的数据必须可见标"演示"；
- 不许出现下单 / 平仓 / 「一键止损」类按钮或文案；
- PAT 只用于 clone/push，本轮回推确认后按你说的撤销或轮换。

### 后端这边同步做

Studio 第一版 PR 回来后，后端会用真账号跑 `COLLAB.md` §4 的 8 条回归
（未登录 401、错密码/错服务器/主密码、限流 429、bind/state/unbind、
日志无明文密码、hermes-route 四个 action），结论写回 PR。
