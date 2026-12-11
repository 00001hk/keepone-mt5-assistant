# Flutter 原生实现 · 开发说明书（Round 1）

> 目的不只是"把 Web 搬过来"，而是**看你能把这件事做到多好**。
> 我们对结果的期待很高，但**不限制你的做法**：架构、状态管理、动效、导航、组件抽象、甚至交互重设计，
> 都由你决定。我们不按"像不像 Web"打分，按"用起来是不是更快、更稳、更顺手"打分。

## 0. 一句话

用 Flutter 做 KeepOne · MT5 只读助理的原生 App：**3 秒内知道账户安不安全、还差多少到红线、下一步做什么**，
并要求它看起来、动起来像 Google 自家产品（Material 3 + 克制的白底）。

## 1. 你已经有的输入

| 材料 | 位置 |
|---|---|
| 设计系统与逐页视觉（已验收） | `docs/design-brief-round1.md`、`docs/quality-bar-pro.md` |
| 体验推演（五场景、8 状态、IA 与返回路径） | `docs/architecture-ux-brief.md`、`code/UX_ARCHITECTURE_AND_COPY.md` |
| 已合并的 Web 实现（参考，不是标准答案） | `code/`（React + Vite，`dist/preview.html` 可直接打开） |
| 接口契约（唯一依据） | `docs/api-contract.md` |
| 七语文案表 | `code/i18n.ts`（可作为初始文案） |
| 设计参考图 | `images/input_file_*.png` |

## 2. 我们想要的结果（结果导向，不规定实现）

### 2.1 功能对等（必须都做到）
1. 登录（真 `kc_sso`：`GET /api/auth/session`，`POST /api/auth/logout`；无"模拟登录"入口）
2. 三步绑定：填账号 / 测试联通（`POST /api/mt5/test`）/ 确认绑定（`POST /api/mt5/bind`）/ 解绑
3. 首页：已绑定账号行 + 两张核心卡（风险哨兵、AI 日志复盘）+ 底部输入栏（可展开对话）
4. 风险哨兵：分数与三色、缓冲/距红线、三条刻度、逐笔持仓（`GET /api/mt5/state?detail=1`，20 秒冷却）、
   红色未确认时拦截返回、桌边哨兵模式（常亮 + 低亮度 + 大字，退出恢复）
5. AI 日志复盘：结论可读、情绪单可展开、下半屏锁定；`demo:true` 必须标"演示"
6. 八个页面状态：空 / 加载 / 有数 / 陈旧 / 错误 / 未登录 / 锁定 / 演示
7. 七语言：zh / en / ja / ko / vi / th / es（可切换、跟随系统、可持久化）
8. 错误映射：六个错误码到中文文案并定位到输入框

### 2.2 体验要求（这部分才是重点）
- **手感**：滚动跟手、点击 90ms 内反馈、页面切换 ≤ 250ms、动效 60fps（中端安卓真机为基准）。
- **克制的表达**：不堆动效，但每个动效都要解释状态变化（数值滚动 = 值变了；三色过渡 = 风险变了）。
- **可读性**：数字等宽、千分位、负号用 U+2212；"还剩多少"永远比"分数"更显眼。
- **诚实**：`stale:true` 不许写"实时"；`positions:null` 不许渲染成"没有持仓"；无历史就不显示历史摘要。
- **无障碍**：对比度 ≥4.5:1、触控 ≥44、语义标签完整、`prefers-reduced-motion` 对应 Flutter 的
  `MediaQuery.disableAnimations` / `AccessibilityFeatures` 要有降级。
- **离线与超时**：请求 25 秒超时、断网可重试、错误不白屏。

### 2.3 我们不要求
- 不要求 1:1 复刻 Web 的 DOM 结构或像素；**如果你觉得某处能做得更好，就改，并在说明里写清理由**。
- 不要求沿用 Web 的组件拆分；Flutter 应该有 Flutter 的抽象方式。
- 不要求你现在做完所有功能——**做不到的（推送、真实复盘、识图）做锁定态即可**。

## 3. 明确交给你决定的（我们不给答案）

| 决策点 | 我们的态度 |
|---|---|
| 状态管理（Riverpod / Bloc / Provider / 自建） | 你选，写清理由 |
| 路由与深链（go_router / Navigator 2.0 / 自建） | 你选；要考虑推送落地页与红色返回拦截 |
| 主题体系（ThemeExtension / 自建 token 层） | 你选；要求业务代码零硬编码色值 |
| 动效实现（隐式 / 显式 AnimationController / Rive / shader） | 你选；只要 60fps 且可降级 |
| 是否做平板/横屏/桌面适配 | 加分项，不强求 |
| 是否加触觉反馈、音效 | 加分项，你自己判断该不该有 |
| 是否自己画图标/自建组件库 | 加分项 |
| 目录结构与分层 | 你定；要求新人能看懂、可测试 |

## 4. 硬约束（只有这些，别越线）

1. **只提醒 · 不下单 · 不托管资金**：代码里不得出现任何下单/改单/平仓调用或按钮文案。
2. **只读密码**：绑定只收投资者密码；主密码要被拒绝并给出明确文案。
3. **不伪造数据**：接口 `demo:true` 或本地假数据必须可见标注"演示"，不得伪装成用户真实数据。
4. **凭据安全**：不把 `kc_sso`、密码、token 写进仓库、日志或截图。
5. **包名**：`hk.keepone.mt5assist`（与现有主 App `hk.keepone.app` 区分，避免互相覆盖）。
6. **不能改后端**：需要新字段走 Issue；找不到字段就降级显示，不要自己造接口。

## 5. 环境（我们这边能复现你的构建）

- Flutter **3.24.5 stable** / Dart 3.5.4（如果你需要更高版本，说明原因，我们可以升级）
- 目标平台：Android（minSdk 23、targetSdk 34）+ iOS 工程结构可留空
- 构建命令请写进 `app/README.md`，例如：`flutter pub get && flutter build apk --release --dart-define=API_BASE=https://keepone.win`
- 本机没有 Google 服务，别依赖需要 Play Services 的插件（推送先做锁定态）

## 6. 交付物

1. `app/`：完整 Flutter 工程（含 `pubspec.yaml`、`lib/`、`assets/`、`android/`），`flutter analyze` 无 error、无 warning。
2. `app/README.md`：构建命令、API base 配置方式、目录说明、关键决策（≤1 页）。
3. `app/DECISIONS.md`：**你改了什么、为什么改、和 Web 版有哪些不同**（这部分我们很看重——能看出你判断力）。
4. 截图：390×844 与 1440（平板/桌面）各 5 屏 —— 未登录 / 未绑定 / 绑定中 / 绿色 / 红色 + 复盘页 + 锁定态。
5. 一份 release APK（`app/build/app/outputs/flutter-apk/app-release.apk`），或说明为什么打不出（我们这边可代打）。
6. 可选加分：golden test、动效录屏（GIF）、性能 profile 截图（frame chart）。

## 7. 联调方式

- 数据：本地起我们的 mock（仓库根 `python3 mock/server.py`，端口 8787），或你自己写 Dart 假数据层——
  **但接口路径、字段名、错误码必须与 `docs/api-contract.md` 一致**，这样换真后端时不用改代码。
- 真后端联调：等 Studio 版通过评审后，由 KeepOne 提供测试账号与一次性 kc_sso（不进仓库）。
- 推送：留接口位（`PUSH_ENABLED=false`），不对接任何厂商通道。

## 8. 我们怎么评（提前告诉你，不是压力是标尺）

| 维度 | 权重 | 看什么 |
|---|---|---|
| 体验完成度 | 40% | 五场景是否真的顺畅；红色/桌边模式/逐笔持仓是否"能用" |
| 工程与判断 | 25% | 结构清晰、DECISIONS 有洞察、该改的地方敢改 |
| 视觉与手感 | 20% | 与设计系统一致、动效 60fps、触控与滚动跟手 |
| 稳健性 | 10% | 8 状态、错误映射、超时/断网、a11y、降级 |
| 文档 | 5% | 我能按 README 一条命令构建出来 |

## 9. 提交方式

- 分支：`studio/flutter-round1`（推旧仓库 `00001hk/keepone-growth-ops`，KeepOne 同步到公开仓库并开 PR）。
- 只动 `mt5-assistant/app/`（新增），**不要改 `code/`（Web 版已验收）**。
- PR 描述里贴：构建命令、5 组截图、`DECISIONS.md` 摘要。

## 10. 最后一句话

按做到极致来：**你可以推翻我们的交互，只要理由更强。**
我们要看的不是你听话，而是你在这些约束下能做出什么水准的东西。
