# KeepOne · MT5 只读助理（Flutter Android 原生版）

只提醒、不下单、不托管资金。包名：`hk.keepone.mt5assist`（与主 App `hk.keepone.app` 隔离，无 Google Play Services 依赖）。

## 1. 一条命令构建与验证

> 环境基线：**Flutter 3.24.5 stable / Dart 3.5.4**，Android `minSdk 23 / targetSdk 34`。

```bash
cd mt5-assistant/app
flutter pub get && flutter analyze && flutter test && flutter build apk --release --split-per-abi --dart-define=API_BASE=https://keepone.win
```

产物路径：`build/app/outputs/flutter-apk/app-arm64-v8a-release.apk`（约 18–20MB；若仅打 arm64 单包可传 `--target-platform android-arm64`）。

### 联调参数（`--dart-define`）

| 变量 | 默认值 | 说明 |
|---|---|---|
| `API_BASE` | `https://keepone.win` | 后端根地址；本地连接仓库 `mock/server.py` 时传 `http://10.0.2.2:8787`（Android 模拟器）或真机局域网 IP |
| `QA_PANEL` | `false` | `false` 时 Release 包隐藏 QA 工具栏；设 `true`（或 Debug 运行）可开启 8 状态 / 三色 / 7 语 / Reduced-Motion 验证抽屉 |
| `PUSH_ENABLED` | `false` | 预留推送接口位，当前保持锁态，不接入厂商或 GMS 推送 |

## 2. 目录结构

```text
lib/
├── main.dart / app.dart         # 入口、深链与响应式壳层（<600dp 手机满宽 / >=600dp NavigationRail + 880dp 居中）
├── config/app_config.dart       # --dart-define 环境变量读取
├── theme/kc_tokens.dart         # --kc-* 设计令牌唯一真相源（业务代码零散落色值）
├── l10n/kc_strings.dart         # zh / en / ja / ko / vi / th / es 7 语词典与错误码映射
├── models/mt5_models.dart       # 严格对齐 docs/api-contract.md 的不可变数据模型
├── services/
│   ├── device_bridge.dart       # 原生 MethodChannel：桌边模式真硬件调暗常亮、Android WebView kc_sso、KeyStore 加密存储
│   └── kc_api_client.dart       # 25s 超时、kc_sso Cookie 传递、429 Retry-After 解析、?detail=1
├── state/app_controller.dart    # 分层状态控制器、20s ?detail=1 冷却计时、8 状态覆盖与 7 语持久化
├── widgets/                     # SensoryLogo、RiskGauge、ThresholdBar、SparklineChart、LockedModuleCard、HermesBottomBar
└── screens/                     # Login、Home、Bind、RiskSentinel（含红警 PopScope 拦截与桌边模式）、DailyReview
```

## 3. 关键决策速览（详见 `DECISIONS.md`）

- **状态与路由**：零第三方框架依赖，使用 `ChangeNotifier + InheritedNotifier` 与显式 `PopScope` 守卫红警返回路径。
- **零 Play Services**：通过 `MainActivity.kt` 自研仅 130 行原生桥接实现硬件常亮调暗（桌边模式）、内嵌 `WebView` 抓真 `kc_sso` Cookie 与 KeyStore 加密存储，不引入任何 GMS 插件。
- **体验重构**：首页摒弃「三张同权卡片 + 固定聊天栏」，改为主次分明的「3 秒缓冲主卡 + 复盘次卡 + 键盘友好 BottomSheet」。
