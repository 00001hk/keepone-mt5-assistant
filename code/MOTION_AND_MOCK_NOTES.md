# Round 1 文件清单、动效说明与 Mock 使用位置

## 1. 动效时长与曲线（严格遵循 `docs/design-brief-round1.md`）

| 场景 | 时长与曲线 | 说明 |
|---|---|---|
| 页面切换 | `220ms cubic-bezier(.2, 0, 0, 1)` | 淡入 + `8px` 上移 |
| 卡片 / 按钮按压 | `90ms cubic-bezier(.2, 0, 0, 1)` | `scale(0.985)` |
| 三色切换 | `320ms` 颜色过渡 + `requestAnimationFrame` 三次缓动 | 风险分数 `tabular-nums` 数字平滑滚动 |
| 骨架屏 | `1.2s linear infinite` | 仅首屏初始化微光占位 |
| 红色警报 | `1.6s ease-in-out infinite` 呼吸边框 | `prefers-reduced-motion` 下自动降级为静态红边 |
| 感官助理 Logo | `IDLE 2.8s` 呼吸 / `SCANNING 1.4s` 扫光 / `ALERT 1.2s` 脉冲 | 严格无五官（状态指示器） |

## 2. 本轮新增与修改文件（仅 `code/`）

- `code/UX_ARCHITECTURE_AND_COPY.md`：Round 2 核心 UX 交付文档（IA 树、页面跳转与红警返回拦截图、S1–S5 五场景推演与放弃方案、四页八状态矩阵、逐屏改版说明、术语表与全量中英文案表）。
- `code/components/ArchitectureUxView.tsx`：App 顶部 QA 栏直达的交互式架构推演与文案体系查看页。
- `code/mt5AndHermesClient.ts`：统一 API 客户端（25s 超时、429 `Retry-After`、6 类错误码中文/英文定位映射、`credentials: "include"`、mock 登录态接口封装）。
- `code/KeepOneApp.tsx`：56px 顶栏（`stale` 禁显实时）、启动/登录页（`kc_sso` 模拟会话）、克制极简首页（感官助理 + S5 离线摘要条 + 账户条含 Persona D 多账户切换 + 缓冲主显两卡 + 胶囊输入栏）、顶部预览尺寸切换（`390×844` / `1440`）、五态直达、模拟推送落点、红色返回拦截与八状态验证栏。
- `code/components/SensoryAssistantLogo.tsx`：无眼无口等轴测四色六边形数字「1」状态指示器（已移除纯装饰性粒子，仅保留解释性微动效）。
- `code/components/BindingWizard.tsx`：S1 安全定心卡前置（含折叠《在哪里找？》）、常用券商快捷标签自动带出 Server、50px/12px 输入框、密码显隐、六类错误码锚定到对应输入框、二次确认解绑弹窗。
- `code/components/RiskSentinelView.tsx`：S2/S3 重构：未确认红色进克制三要素全屏（附明确「仅停警报不平仓」说明）、半圆分数仪表盘与 320ms 数字滚动、三条动态阈值刻度条（全读接口字段）、`positions: null` 释义条、亮度 15% 桌边哨兵模式、支持全 8 状态渲染。
- `code/components/DailyReviewView.tsx`：S4 结论先行（人话结论 → 可点开的情绪单标签证据 → 止盈轨迹 → 4 KPI → 下半屏磨砂锁态逐笔时间线），支持全 8 状态与「演示数据」标。
- `code/components/LockedModuleCard.tsx`：`blur(6px)` + `60%` 白色磨砂层 + 居中锁图 + 一句说明 + 可选倒计时（无出口按钮）。
- `code/components/HermesBottomBar.tsx`：胶囊输入栏 + `env(safe-area-inset-bottom)` + 52vh 展开对话流（「演示」标签）。
- `code/components/ComponentCatalogView.tsx`：组件清单页与动效演示一屏展示。

## 3. 哪里使用了 Mock 数据

1. **会话登录 (`authApi.demoLogin`)**：在无 `keepone.win` 登录态的预览环境内建立本地模拟 `kc_sso` Cookie。
2. **三步绑定与风险哨兵 (`/api/mt5/*`)**：由本地 mock 服务提供校验、限流、错误码与 `?force_profile=green|purple|red` 三色切换，所有阈值均从 `/api/mt5/state` 返回字段读取，界面未写死。
3. **AI 日志复盘与底部对话 (`/api/ai/hermes-route`)**：返回 `demo: true`，页头与对话卡片均明确标注「演示数据」/「演示」。
4. **四处锁态模块**：逐笔持仓明细、真实截图识图、真实复盘逐笔时间线、手机强提醒推送均按磨砂锁态展示，未调用未上线后端接口。
