# DECISIONS — Flutter 原生版架构判断与 Web 版体验重构说明

> 核心原则：**不把 Web 端 DOM 照搬到移动端**，而是在保持 100% 接口与安全红线对等的前提下，用 Flutter 原生能力把「3 秒确认安全、高危零误触、只读无心理负担」做到更稳、更跟手。

---

## 1. 技术选型与工程判断

| 决策项 | 采用方案 | 放弃方案 | 理由与工程收益 |
|---|---|---|---|
| **状态管理** | 纯 SDK `ChangeNotifier + InheritedNotifier` 分层 (`AppController` + 注入 `KcApiClient`) | Riverpod / BLoC / GetX | 在 Flutter 3.24.5 上零代码生成与三方依赖漂移风险；通过构造函数注入 `KcApiClient` 可 100% 无网络跑单元测试与 Widget 测试，60fps 局部监听刷新粒度清晰。 |
| **路由与红色返回拦截** | 枚举路由状态 + `Navigator` / `PopScope(canPop: !isUnackedRed)` + 原生深链 (`hk.keepone.mt5assist://sentinel`) | 静态字符串路由表 + 传统 `WillPopScope` | 适配 Flutter 3.24 非弃用 API；`PopScope` 在系统侧滑返回与 AppBar 返回键上共享同一确认弹窗逻辑，杜绝高危未确认悄悄退出。 |
| **主题与设计令牌** | `ThemeExtension<KcTheme>` 单一文件 `lib/theme/kc_tokens.dart` | 分散的静态常量类或页面内 `Color(0xFF...)` | `Theme.of(context).extension<KcTheme>()` 直接随系统主题与高对比/无动画策略传递；业务层零硬编码色值（可直接 `grep` 校验）。 |
| **图形与动效实现** | 自绘 `CustomPainter`（等轴测六边形 Logo、半圆风险仪表、动态刻度条、断口 Sparkline）+ 显式 `AnimationController` + `AnimatedSwitcher` | Lottie / Rive / 第三方图表库 | 零外部资源加载延迟，首屏即渲染；可控帧率稳定 60fps；遇到 `MediaQuery.disableAnimationsOf(context)` 时直接 snap 至终态（0ms 纯色切换，红框退化为静态 `4px` 实线）。 |
| **真 `kc_sso` 与桌边常亮（无 GMS）** | `MainActivity.kt` 原生 `MethodChannel`（Android `WebView` + `CookieManager` + `WindowManager.screenBrightness` + Android KeyStore AES-GCM） | `webview_flutter` + `wakelock_plus` + `flutter_secure_storage` | 明确规定测试机无 Google Play Services，且为保证在 Flutter 3.24.5 / AGP 8 下零原生依赖冲突直接打通 Release APK，核心能力仅用不到 140 行标准 Android API 原生实现，无需外部插件。 |
| **平板与自适应布局** | `< 600dp` 手机满宽 + `>= 600dp` 左侧 `NavigationRail` + 内容 `maxWidth: 880dp` 居中 | 仅拉伸手机布局 | 让平板/桌面用户无需把手机卡片拉宽到 1400px，同时单手持握时底部触控热区全部 ≥48dp。 |

---

## 2. 我在哪些地方推翻了 Web 版的交互（及理由）

### 改动 A：首页从「Logo 卡 + 双等权卡 + 粘性输入框」改为「3 秒缓冲焦点主卡 + 复盘次卡 + BottomSheet 问答」
- **Web 原交互问题**：Web 版首页上半屏 Logo 占高大，下面两张卡（风险哨兵 & AI 复盘）尺寸视觉权重完全相同，且底部输入条在 390px 屏幕易与下方卡片争夺可视高度或与系统键盘打架。
- **Flutter 改法与理由**：
  1. 把「当前账户是否安全 · 还剩多少美元缓冲」做成 **唯一视觉高点 Hero 卡**（44px 等宽 `tabular-nums` 数字 + `risk_level` 语义底色），AI 复盘退居第二视觉层（始终带「演示」标签）。用户在 3 秒内视线只落一个焦点。
  2. 底部胶囊条仅作轻量触发器，点击提问或传图后拉起原生 `showModalBottomSheet`（`isScrollControlled: true` + `viewInsets.bottom` 避让），彻底解决软键盘弹出遮挡输入框与卡片的问题。

### 改动 B：绑定表单绑定精准 `FocusNode` 与就近错误定位 + 429 实时倒计时
- **Web 原交互问题**：出错后有时需要用户自己再点对应输入框修正；`rate_limited` 提示后按钮仍可误触。
- **Flutter 改法与理由**：
  - 按 `docs/api-contract.md` 的 6 类错误码绑定 3 个输入焦点：
    - `server_unreachable` → 自动聚焦 `Server` 栏并高亮提示；
    - `readonly_required` → 自动聚焦只读密码栏 **并自动展开《什么是只读密码？》卡片**，当场打消误填交易密码的疑虑；
    - `rate_limited` → 解析 `Retry-After` 响应头，将按钮切换为动态读秒禁用态，避免用户连续重试加重限流。

### 改动 C：登录屏严守「无模拟登录入口」，同时保留 Reviewer 真 Cookie / 本地 Mock 联调口
- **红线约束**：Web 预览环境带有本地测试便利按钮，而 Flutter 生产需求明确要求 **无"模拟登录"入口**。
- **工程落地**：
  - 主按钮唯一为 **「通过 KeepOne 账号登录 (kc_sso)」**，拉起内置安全 WebView 完成真实站点认证并抓取 `kc_sso` Cookie。
  - 若 KeepOne 评审阶段提供一次性 `kc_sso`（见说明书 §7），界面次级折叠链接「输入一次性会话 Cookie / 切换接口地址」允许填入并立即调用 `GET /api/auth/session` 校验真伪——既不造假登录，又不卡死无浏览器回调的命令行/本地 mock 联调。

### 改动 D：桌边哨兵模式从“视觉降暗”改为“真硬件亮度 15% + 屏幕常亮 + 退出自动复原”
- **改法**：利用 Android 原生 `WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON` 与 `screenBrightness = 0.15f`，进入桌边模式时真正降低 OLED 功耗与夜间刺眼度，并在组件 `dispose()` 或系统返回时立即恢复 `-1.0f`（系统默认亮度）与熄屏策略。

### 改动 E：彻底删除无历史时的“离线 7 天摘要 −$44.00”伪数据块
- **改法**：当 `/api/mt5/state` 未返回真实 `offline_digest` 字段时，首页绝不渲染假亏损金额；仅当接口返回真实历史字段或 QA 面板主动切换 `Demo` 态（带明显「演示」角标）时展示。

### 改动 F：语义化触觉反馈（Haptic）与 `disableAnimations` 联动
- **改法**：点击券商快捷标签用 `selectionClick()`，测试通过用 `mediumImpact()`，触发未确认红色警报用 `heavyImpact()`；当系统开启减弱动画（`MediaQuery.disableAnimationsOf(context)`）时同步降级动效为 0ms 瞬切并收敛静态 `4dp` 红框。
