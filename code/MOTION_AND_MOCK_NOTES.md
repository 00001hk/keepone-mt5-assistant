# Round 1 & PR #2 评审修复文件清单、动效说明与 Mock 使用位置

## 1. 动效时长与曲线（严格遵循 `docs/design-brief-round1.md` & `prefers-reduced-motion`）

| 场景 | 时长与曲线 | `prefers-reduced-motion` 降级 |
|---|---|---|
| 页面切换 | `220ms cubic-bezier(.2, 0, 0, 1)` | `0.001ms` 即时切换，无位移动画 |
| 卡片 / 按钮按压 | `90ms cubic-bezier(.2, 0, 0, 1)` | 即时响应，无缩放 |
| 三色切换 | `320ms` 颜色过渡 + `requestAnimationFrame` 三次缓动 | 颜色与风险分数值 `0ms` 即时更新 |
| 骨架屏 | `1.2s linear infinite` | 停止闪光动画，保持静态占位 |
| 红色警报 | `1.6s ease-in-out infinite` 呼吸边框 | 自动降级为静态 `4px` 实线红框 (`var(--kc-crit)`) |
| 感官助理 Logo | `IDLE 2.8s` 呼吸 / `SCANNING 1.4s` 扫光 / `ALERT 1.2s` 脉冲 | 全部停止并保持 `opacity: 1` 静态显示 |

> QA 预览栏内置 `reduced-motion: ON/OFF` 开关（挂载 `.force-reduced-motion`），可直接在浏览器一键验证降级效果。

## 2. 本轮构建与代码清单（全部在 `code/` 内）

- `code/package.json`、`tsconfig.json`、`tailwind.config.js`、`vite.config.ts`、`index.html`、`src/main.tsx`、`src/standalone.css`、`scripts/make-preview.mjs`：区分生产构建 `npm run build:app`（`dist/index.html` + `assets/`，无 QA 壳与设备框）与评审预览 `npm run build:preview`（`dist/preview.html`，保留 QA 工具栏）。
- `code/styles/tokens.css`：设计令牌唯一真相源（`--kc-*` CSS 变量 + 5 档字号 + 3 档阴影 + `@media (prefers-reduced-motion: reduce)` + `:focus-visible`）；业务 `.tsx/.ts` 文件零硬编码 `#HEX`。
- `code/i18n.ts`：完整 7 语支持（`zh / en / ja / ko / vi / th / es`），含货币格式化与标准负号 `U+2212` (`−`)。
- `code/types.ts`：对齐 `docs/api-contract.md`（含 `positions.list[]` 可选 `sl/tp`、`currency`、`offline_digest` 及错误码映射）。
- `code/mt5AndHermesClient.ts`：统一 API 客户端（25s 超时、429 `Retry-After`、7 语错误定位、`credentials: "include"`、`GET /api/mt5/state?detail=1`、`§5.5` 真 `kc_sso` 会话接口 + 仅本地预览白名单 `mockDemoLogin`）。
- `code/KeepOneApp.tsx`：56px 顶栏（7 语切换 + `stale` 禁显实时）、真 `kc_sso` 登录入口（mock-only `demo-login`）；生产模式默认隐藏 QA 工具栏与模拟设备框（仅非 PROD / `VITE_QA_SHELL=1` / `?qa=1` 开启），手机满宽 `min-h-[100dvh]`、桌面 `max-w-[880px]` 居中；S5 离线摘要在无真实历史时默认隐藏（仅 QA `demo` 态显示且标注「演示」）。
- `code/components/SensoryAssistantLogo.tsx`：四色等轴测六边形状态指示器（仅 `--kc-g-*` / `--kc-*` 令牌）。
- `code/components/BindingWizard.tsx`：三步只读绑定 + `aria-describedby` / `aria-invalid` 就近标红报错 + 7 语说明。
- `code/components/RiskSentinelView.tsx`：三色风险哨兵 + 未确认红警三要素全屏 + **真实 `GET /api/mt5/state?detail=1` 逐笔持仓列表（20 秒冷却刷新）** + 桌边哨兵模式 + 手机强提醒推送锁态。
- `code/components/DailyReviewView.tsx`：结论先行 AI 复盘（标注「演示数据」）+ 下半屏逐笔复盘时间线磨砂锁态。
- `code/components/LockedModuleCard.tsx`：`blur(6px)` + `60%` 白底磨砂锁态。
- `code/components/HermesBottomBar.tsx`：底部胶囊输入栏 + 52vh 展开演示对话流。
- `code/components/ComponentCatalogView.tsx`：设计令牌 `--kc-*`、字号、控件与动效规范清单页。
- `code/components/ArchitectureUxView.tsx`：Round 2 架构推演、8 状态矩阵与 7 语核心文案表展示页。

## 3. Mock 与锁态边界说明

1. **会话认证 (`§5.5`)**：生产域名（`keepone.win` / `00001.hk`）仅请求 `GET /api/auth/session` 与 `POST /api/auth/logout`，未登录直接跳真 `kc_sso` 登录页；`POST /api/auth/demo-login` 与 `mockDemoLogin` 按钮仅在本地预览（`localhost` / `127.0.0.1` / `file://`）显示与允许。
2. **风险哨兵与逐笔持仓 (`/api/mt5/state?detail=1`)**：已接入逐笔持仓明细列表（`positions.list[]`），并遵守后端 20 秒最小拉取间隔冷却；当 `positions: null` 时明确提示「缓存省略，不代表无持仓」。
3. **AI 日志复盘与底部对话 (`/api/ai/hermes-route`)**：返回 `demo: true`，显式标注「演示 / 演示数据」。
4. **当前保留的 3 处磨砂锁态**：真实截图识图自动填表（`Bind`）、手机强提醒推送（`Sentinel`）、真实逐笔成交复盘时间线（`Review`）。
