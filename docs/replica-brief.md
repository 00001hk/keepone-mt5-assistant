# 高保真复刻模板 · 开发说明书（Strategy Analytics Template）

> 参考站：`https://www.darwinexzero.com/zh/darwin/FZDA/performance`（解剖见 `docs/reference-darwinex.md`）
> 要的不是"再做一个页面"，而是**一套能复用的分析模板**：keepone.win 的策略详情、Windows 桌面端、考试端 App
> 以后都直接用它拼装。所以这一轮的核心交付是**组件库 + 三张模板页 + 数据契约**。

## 0. 什么叫"高度复刻"（先对齐方法，避免白做）

复刻的是**四样东西**，不是像素级的品牌抄袭：

1. **信息架构**：KPI 带 → 主栏 tab（6 个）→ 右栏固定卡；先给结论、再给细节。
2. **数据密度**：一屏里表格能放 8–14 行、KPI 四个、图表一张；拒绝大留白和"卡片里再套卡片"。
3. **表格规范**：紧凑行高、等宽数字、右对齐、正负色、空值 `—`、表头吸顶、首列冻结、可排序、可导出 CSV、年份×月份的分组列。
4. **视觉层级**：深色分析台底 + 卡片分层 + 橙色主强调 + 绿/红语义色 + `Last update` 这类"可信度标注"。

**不要**：抄它的 logo、图标、文案、品牌名；也不必逐像素同色（我们用自己的品牌橙 `#F26522`）。

## 1. 交付物（缺一项算没交）

### A. 组件库（`app/lib/design/`，全部数据驱动、零业务耦合）
| # | 组件 | 必须支持的形态 |
|---|---|---|
| 1 | `KpiStrip` / `KpiCard` | 4 格等宽；标签 + 大数字 + 单位 + 可选 delta；负值红、正值绿 |
| 2 | `KeyValueTable` | 两列键值、多行分组、交替分隔线、右对齐等宽数字 |
| 3 | `MonthlyReturnTable` | 行=年份、列=Jan…Dec+Total；表头吸顶；单元格着色；支持"进行中"最后一月淡显 |
| 4 | `SortableTable<T>` | 泛型表格：列定义（宽度/对齐/格式/颜色规则）、点击排序、sticky header、首列冻结、CSV 导出 |
| 5 | `DistributionHistogram` | 分箱直方图，正负分色，tooltip，横轴刻度 |
| 6 | `AreaSeriesChart` | 区间曲线 + 面积渐变 + 十字光标 tooltip + 参照线（如创建日）+ 折线/K 线切换 |
| 7 | `ScatterPlot` | 两维散点（x 时长 / y 收益），悬停明细，异常点高亮 |
| 8 | `BarsByCategory` | 横向/纵向条（资产权重、按小时、按星期），正负分色 |
| 9 | `RangeChips` | YTD/1D/1W/1M/3M/6M/1Y/2Y/ALL，单选，键盘可达 |
| 10 | `SegmentedTabs` | 主 tab（6 个）+ 子 tab（Daily/Weekly、Days/Weeks/Months），下划线或胶囊 |
| 11 | `RailCard` | 右栏卡片（标题 + 大号主值 + 副行 + 可选进度条 + 折叠） |
| 12 | `RankBadge` | `#4,710 / 8,808` + `+91 today`（涨绿跌红） |
| 13 | `ProgressRating` | 0–100 评分条 + 保底评分条（双条不同色） |
| 14 | `ModuleHeader` | 标题 + `Last update: …` + 右侧动作（切换/导出/说明气泡） |
| 15 | `EmptyLocked` | "Not available + 一句原因 + 解锁条件"（相关性那种） |
| 16 | `DataTableSkeleton` | 加载骨架：行占位与真实行高一致（不许跳动） |

每个组件要 7 态：`default / hover / focus-visible / disabled / loading / empty / error`，并在 `app/lib/design/catalog_page.dart` 里给出一屏总览。

### B. 三张模板页（`app/lib/pages/strategy/`）
1. **业绩页**：KPI 带 + Return 曲线（含参照线）+ Return per month 表 + Statistics 键值表 + Return distribution + Best/Worst + Drawdown 表 + 右栏四卡。
2. **策略分析页**：Strategy statistics 键值表 + Duration vs Profit 散点 + MFE/MAE + Monthly rotation。
3. **资产与时段页**：资产权重条 + 按小时交易分布 + 按星期收益。

三页都要 **1440 与 390 两档**：桌面 12 栅格（主栏 8 + 右栏 4），手机单列、右栏下沉、表格横向滚动并冻结首列。

### C. 数据契约
- `app/design/fixtures/*.json`：按 `docs/reference-darwinex.md` 第五节的 schema 造 2 套假数据（一套"新手无历史"，一套"成熟 3 年"）。
- 页面只吃 JSON，不写死任何数字；缺字段一律渲染 `—`。

### D. 文档
- `docs/design-system-analytics.md`：令牌（颜色/字号/间距/圆角/阴影）、栅格、表格规则、图表规则、7 态说明、键盘与无障碍约定。
- `docs/component-usage.md`：每个组件 3 行用法（什么时候用 / 什么时候别用 / 坑）。
- `DECISIONS-ANALYTICS.md`：你推翻参考站哪些做法、为什么（这部分我很看重）。

### E. 截图与验证
- 1440×900 与 390×844 各三页截图（含 hover 态 1 张、空态 1 张）。
- 表格验收：排序、冻结、CSV 导出、>200 行滚动不卡（给一帧 frame chart 或说明）。
- 无障碍：键盘 Tab 能走完 tab→chips→表格排序→导出；对比度 ≥4.5:1；`textScaler 1.3` 不溢出。

## 2. 硬约束

1. 只读产品：不出现下单/平仓/资金操作入口。
2. 数据必须来自 fixture/接口，**不许写死数字**；空值统一 `—`。
3. 不复刻品牌资产（logo、图标、文案、品牌名）。
4. 不许引入需要 Google Play Services 的依赖；图表优先自绘（`CustomPainter`）或纯 Dart 库。
5. 桌面优先：1440 是主判断尺寸，手机必须能用但不为手机牺牲密度。
6. 我们后续要给 Windows 桌面用：**不能用移动端专有 API**（`MethodChannel` 只在 Android 分支里用）。

## 3. 验收我按这个打分

| 维度 | 权重 | 看什么 |
|---|---|---|
| 表格质量 | 30% | 列宽/行高/对齐/着色/空值/吸顶/冻结/排序/导出/200 行滚动 |
| 信息密度与层级 | 25% | 1440 一屏能否同时给出 4 KPI + 图表 + 表格；右栏是否稳定不跳 |
| 组件可复用性 | 20% | 是否数据驱动、是否有 catalog 页、换一套 JSON 是否直接长出新页 |
| 视觉完成度 | 15% | 深色分析台气质、数字等宽、间距统一、无 emoji |
| 工程与文档 | 10% | analyze 零问题、test 有覆盖、README/DECISIONS 写清 |

## 4. 提交

- 分支 `studio/analytics-template`（推 `00001hk/keepone-growth-ops`，我们同步到公开仓库开 PR）。
- 只新增：`app/lib/design/`、`app/lib/pages/strategy/`、`app/design/fixtures/`、`docs/design-system-analytics.md`、`docs/component-usage.md`、`DECISIONS-ANALYTICS.md`；**不要动已有 `screens/` 的业务页**（除非只是引用新组件）。
- 环境同上一轮：Flutter 3.24.5 / Dart 3.5.4，`flutter analyze` 零问题、`flutter test` 全绿、`--split-per-abi` 能出包。

## 5. 一句话

**做成"以后我们自己拼页面只要换 JSON"的程度**：组件够原子、表格够硬、三张模板页能当范例。
这一轮交付完，界面就不需要你再做了——所以我们一次做对。
