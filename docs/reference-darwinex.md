# 参考站解剖：Darwinex Zero · DARWIN 业绩页（我们的"框架教科书"）

> 目标页：`https://www.darwinexzero.com/zh/darwin/FZDA/performance`
> 用途：keepone.win 的策略/智能体详情、Windows 桌面端、考试端 App 都要长成这样——**信息密度高、表格能读、数字可信**。
> 说明：本文是**结构与规范**的解剖，不是抄袭品牌视觉。颜色/字体数值为示值取色，复刻时以实际取色为准。

---

## 一、整体骨架（1440 桌面）

```
[顶栏 64]  左：返回 + 上一个/下一个 DARWIN + 当前排名  中：本月名次  右：语言 / 登录 / 注册(主按钮)
[标题条 96] 左：色块 + 代号徽标（FZDA）  中：等级/积分 chip  右：— 
[说明 2 行] DARWIN 是什么（一句话定义 + More information 链接）
[KPI 带 4 格] Return since inception | Max. drawdown | Return last 6M | AUM
───────────── 橙色分隔线 ─────────────
[左主栏 2fr]                          [右栏 1fr，340–360px 固定]
 Tab 条（6 个）                        ① Current quote（价格/涨跌/today/时间）
 时间范围 chips（YTD 1D 1W 1M 3M 6M 1Y 2Y ALL）
 内容区（按 tab 换）                    ② 交易员卡（头像/名字/Active since）
                                       ③ DarwinIA 参与（大号等级词 + 当前名次 #/总数 + 今日变化）
                                       ④ Rating（当前评分进度条 / 保底分配评分 / Bonus 进度）
```

- 栅格：桌面 12 列，主栏 8 列、右栏 4 列；主栏内卡片上下堆叠，卡间距 16。
- 移动端（<900）右栏整块下移，主栏全宽；表格横向可滚动且首列冻结。

## 二、模块清单（按 tab）

### Tab 1 `Return / Risk`（默认）
| 模块 | 形态 | 关键字段 |
|---|---|---|
| Return 曲线 | 面积图 + 十字光标 tooltip + 创建日竖线标记 + 折线/K 线切换 | 时间序列（date, quote）、创建日、区间涨跌 |
| DarwinIA allocation | 按月的柱/条（分配额随时间） | month, allocation |
| Return per month | **表格**：行=年份，列=Jan…Dec + Total；表头固定；单元格红/绿着色，负值带括号或直接负号 | year, m1..m12, total |
| Statistics | **两列键值表**（12 项） | Return、Annualised return、Max. drawdown、Daily STDV、Annualised volatility、Sharpe、Sortino、Skewness、Kurtosis、ATH quote、Days since ATH、Return since ATH |
| Return distribution | 直方图（约 20 档，正负分色），Daily/Weekly 切换；底部两个指标：% winning days、Average daily return | bins[label,count], winning_pct, avg_daily |
| Best and worst moments | Days/Weeks/Months 切换 + **两张 10 行小表**（日期 + %） | best[10], worst[10] |
| Drawdown analysis | **表格**：Depth(%) / Days / Start date / End date，可排序 | depth, days, start, end |

### Tab 2 `Assets & timeframes`
- Asset allocation（品种权重，环图或条）
- Trading time distribution（按小时/时段的交易量条）
- Return distribution by day of the week（周一…周五 的平均收益条，正负分色）

### Tab 3 `Strategy Analysis`
- **Strategy statistics**：两列键值 ~12 行 —— Trades、% long exposure、Daily trade frequency、% winnings、Profit factor、Average winning trade、Average losing trade、Payoff ratio、Average losing trade duration、Average winning trade duration、Duration ratio
- Duration vs Profit（by trade）：散点（x=持仓时长，y=收益），可悬停
- Max. positive/negative excursion per position：MFE/MAE 分布
- Signal account risk management：说明 + 指标
- Monthly rotation：月度换手/轮动

### Tab 4 `Capacity`
- 长文解释（Toxicity / Divergence / Slippage / Flow toxicity）+ 对应指标卡与图；右侧给"当前能力上限"

### Tab 5 `Correlation`
- 与其他 DARWIN 的相关性（矩阵/条形）；不满足条件时显示"Not available + 原因"

## 三、表格规范（这是重点）

| 规则 | 做法 |
|---|---|
| 表头 | 12.5px，全大写或半粗，灰底或透明+下划线；`position: sticky` |
| 行高 | 36–40（紧凑型），分组行 44 |
| 数字 | 等宽（tabular-nums），右对齐；百分比保留 2 位；货币带符号 |
| 颜色 | 正=绿、负=红、零/空=灰 `—`；**不要用底色整行染色**，只用文字色 |
| 空值 | 一律 `—`，不要 0 或空白 |
| 列分组 | 年份行 + 月份列（13 列）；右侧 Total 列加粗并带分隔线 |
| 排序 | 支持点击表头切换 ↑↓（Drawdown 这类） |
| 粘性 | 表头 sticky；首列（日期/名称）横向滚动时冻住 |
| 小计 | 表格底部给 Total 行，与数据行用分隔线隔开 |
| 导出 | 每张表右上角留一个「CSV」入口（我们的产品必须有） |

## 四、视觉语言（复刻用）

- 底色 `#0A0F1A`（近黑藏蓝），卡片 `#121A28`，描边 `#1E2735`，圆角 10–12。
- 文字：主 `#FFFFFF`，次 `#8A94A6`，弱 `#5C6678`。
- 强调橙 `#F26522`（分隔线/标题条/徽标），正绿 `#B6FF3B`（涨、CTA），负红 `#FF4D4F`。
- 字体：Source Sans Pro（标题 ExtraBold，正文 Regular）；数字等宽。
- 卡片内边距 16–20；模块标题 15–16 半粗；模块右上角写 `Last update: …`。
- 图表克制：细线、无网格竖线、区域填充 10–20% 透明；tooltip 深色小卡。

## 五、数据契约（我们落库要准备的字段）

```jsonc
{
  "darwin": {"code":"FZDA","name":"fx8848","since":"2024-12-25","tier":"SILVER","bonus_points":0,
             "rank":{"current":4710,"total":8808,"delta_today":91,"period":"2026-12"}},
  "quote":  {"value":98.55,"change":0.39,"change_pct":0.40,"as_of":"2026-12-11T15:46:00Z"},
  "kpi":    {"return_since_inception":-1.43,"max_drawdown":-2.73,"return_6m":-1.43,"aum":0.0,"currency":"EUR"},
  "series": [{"t":"2026-11-12","v":0.2}],
  "monthly_returns": [{"year":2026,"m":[null,null,null,null,null,null,null,null,null,null,-0.99,-0.44],"total":-1.43}],
  "statistics": {"return":-1.43,"annualised_return":null,"max_drawdown":-2.73,"daily_stdv":0.44,
                 "annualised_volatility":null,"sharpe":null,"sortino":null,"skewness":-1.36,
                 "kurtosis":4.74,"ath_quote":100.06,"days_since_ath":28,"return_since_ath":-1.49},
  "distribution": {"bins":[{"from":-0.016,"to":-0.014,"count":1}],"winning_days_pct":45.45,"avg_daily_pct":0.28},
  "best_worst": {"days":{"best":[[date,pct]],"worst":[[date,pct]]},
                 "weeks":{...},"months":{...}},
  "drawdowns": [{"depth":-0.9,"days":12,"start":"2026-11-20","end":"2026-12-02"}],
  "strategy":  {"trades":342,"long_exposure_pct":100,"daily_freq":15.55,"win_pct":27.49,
                "profit_factor":0.46,"avg_win":0.0002,"avg_loss":-0.0002,"payoff":1.21,
                "avg_loss_duration":"6d 21h 13m","avg_win_duration":"14d 2h 10m","duration_ratio":2.05},
  "assets":   [{"symbol":"XAUUSD","weight":0.62}],
  "by_hour":  [{"hour":0,"trades":3}],
  "by_weekday":[{"dow":1,"avg_pct":0.12}]
}
```

## 六、我们从它身上要学的四件事（不是抄像素）

1. **一屏给结论**：KPI 带永远在最上面，四个数说得清"赚没赚、亏多深、最近如何、多少钱在跑"。
2. **表格是产品**：月度收益、统计、回撤、最好最差——全是**紧凑、等宽、可排序、可导出**的表，不是花哨图表。
3. **数字必须可解释**：每个模块右上角有 `Last update`，图表有"创建日"这种参照线，空值写 `—`。
4. **右栏固定**：价格/身份/等级/评分永远在右边一列，滚动主栏时不丢上下文。

> 复刻时把我们自己的数据（agent/席位/EA）映射进上面第五节的 JSON，界面就能直接长出来。
