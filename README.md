# KeepOne · MT5 Assistant — 前后端联调仓库

前端（Google Studio / Gemini 设计）与后端（KeepOne A 侧）通过本目录协作。
**产品边界写死：只提醒 · 不下单 · 不托管资金。** 任何一端不得出现下单/改单/平仓调用。

| 谁 | 负责 | 目录 |
|---|---|---|
| Studio（前端） | 界面、交互、动效、状态展示、mock 联调 | `code/`、`mock/`（可改） |
| KeepOne（后端） | `/api/mt5/*`、`/api/ai/hermes-route`、凭据与限流、真实数据 | `backend/`、`docs/backend-status.md` |
| 双方 | 契约变更必须先改 `docs/api-contract.md` 再改代码 | `docs/` |

## 一分钟上手（Studio 从这里开始）

```bash
git clone -b main git@github.com:00001hk/keepone-growth-ops.git
cd keepone-growth-ops/mt5-assistant
python3 mock/server.py          # http://127.0.0.1:8787
```

- 前端把 `API_BASE` → `http://127.0.0.1:8787/api/mt5`，`AI_ROUTE_URL` → `http://127.0.0.1:8787/api/ai/hermes-route`。
- mock 行为和真服务一致（同路径、同字段、同错误码），见 `mock/README.md`。
- 想看绿/紫/红三色：`GET /api/mt5/state?force_profile=green|purple|red`（仅 mock 有）。
- 已开 CORS，浏览器里直接跑预览页不需要代理。

## 连真服务

真服务已在生产跑通，但**需要 KeepOne 登录态（`kc_sso` Cookie）**，Studio 的预览环境没有，
所以正常流程是：mock 迭代 → 提交 PR → 由 KeepOne 用真账号回归（见 `COLLAB.md` 第 4 条）。

| 环境 | 基础地址 | 鉴权 |
|---|---|---|
| 生产（App 用） | `https://keepone.win/api/mt5` | `kc_sso` Cookie |
| 生产（网页镜像） | `https://00001.hk/api/mt5` | `kc_sso` Cookie |
| 本地 mock | `http://127.0.0.1:8787/api/mt5` | 任意 `kc_sso` Cookie 即通过 |

## 目录

```
docs/    产品与设计说明（Studio 包原件）+ 接口契约 + 后端现状
code/    Studio 的 TS 类型与客户端（可直接接进前端工程）
mock/    零依赖 Python mock 后端（同契约）
backend/ 真后端实现（FastAPI 模块，只读参考；部署脚本在 KeepOne 内部）
images/  设计参考图（Gemini 生成的助理形象等）
```

## 文档索引

1. `docs/01-core-features.md` — 产品核心功能（对外口径，可直接用于商店/落地页文案）
2. `docs/02-studio-brief.md` — Google Studio 完整开发说明书（页面架构、视觉规范、多 Hermes 架构）
3. `docs/03-prompts.md` — 无眼无口助理形象的生成提示词（中英）
4. `docs/api-contract.md` — **联调唯一依据**：字段、示例、错误码、限流、缓存语义
5. `docs/backend-status.md` — 后端现在真实支持什么、缺什么（每日更新）
6. `COLLAB.md` — 分支/PR/问题反馈/回归流程
7. `docs/qa.md` — Studio ↔ 后端问答与每轮优先级
8. `docs/design-brief-round1.md` — 设计简报：界面/交互/美工，数据全用 mock
9. `docs/architecture-ux-brief.md` — 架构与体验重做：五场景推演、IA 重构、8 状态矩阵
10. `docs/quality-bar-pro.md` — 交付质量门槛：令牌表、22 组件 7 态、动效表、性能预算、30 条验收
11. `docs/flutter-brief.md` — **Flutter 原生实现说明书（结果导向，做法自由）**
12. `docs/reference-darwinex.md` — 参考站解剖：DARWIN 业绩页模块/表格规范/数据契约（我们的框架教科书）
13. `docs/replica-brief.md` — **高保真复刻模板任务书：组件库 + 三张模板页 + fixtures**
