# 联合调试协议（Studio ↔ KeepOne 后端）

目标：Studio 用 mock 自由迭代界面，**不碰生产**；需要后端配合的，用本仓库当唯一通道，
KeepOne 用真账号回归并把结论写回来。

## 1. 分支与目录归属

| 分支 | 谁用 | 内容 |
|---|---|---|
| `main` | 双方 | 已验收的契约与文档；`docs/api-contract.md` 以 main 为准 |
| `studio/*` | Studio | 界面代码、组件、样式、动效、mock 增强 |
| `backend/*` | KeepOne | 后端模块、mock 的契约级修正 |

- Studio 只改：`code/`、`mock/`（可新增 fixtures）、`images/`、`docs/03-prompts.md`。
- KeepOne 只改：`backend/`、`docs/backend-status.md`、`docs/api-contract.md`（改契约要写变更记录一行）。
- `docs/01-core-features.md`、`docs/02-studio-brief.md`：**改动必须走 PR 并在描述里说明原因**（对外口径）。

## 2. 提 PR 的规则

1. 一次 PR 只做一件事（一个页面 / 一个组件 / 一处契约修正）。
2. PR 描述必须包含：
   - 改了哪些文件、为什么；
   - 用 mock 拍的截图（390×844 与 1440 各一张）；
   - 有没有动契约（有就附 `docs/api-contract.md` 的 diff 摘要）。
3. **不合并**——KeepOne 评审后合并；冲突由提交方 rebase。
4. 涉及新字段/新接口时，先在本仓库开一个 Issue（模板见下），拿到"后端接单"回复再写前端，
   避免前端先做了一个后端给不出的字段。

## 3. Issue 模板（Studio → 后端）

```md
### 需要后端支持
- 页面/场景：
- 期望字段或接口：（URL + 方法 + 字段名 + 类型）
- 现在的行为：（真实响应片段，或"mock 里是 X，真服务是 Y"）
- 优先级：阻塞发布 / 影响体验 / 优化
- 复现步骤：
```

KeepOne 处理后在 Issue 里回：`已上线`（附真实响应片段）/ `本期不做`（附原因）/ `改契约`（附 PR 链接）。

## 4. 回归流程（真服务，只有 KeepOne 能做）

Studio 合并到 main 后，KeepOne 按下面的清单用真账号跑一遍，结论写回 Issue：

1. 未登录访问五个接口 → 全部 `401 JSON`（不能出现 HTML 登录页）；
2. 正确只读凭据 → `test 200`，`rtt_ms`、`balance/equity` 有值；
3. 错密码 → `401 bad_credentials`；错服务器 → `502 server_unreachable`；
4. 主密码 → `401 readonly_required`；
5. 第 11 次 → `429 rate_limited` + `Retry-After`；
6. `bind` → `binding` 落库；`state` → `risk_*` 字段齐全；`unbind` → `binding:null`；
7. 日志里搜不到明文密码（`grep` 凭据串）；
8. `/api/ai/hermes-route` 四个 action 都返回 `demo:true`。

## 5. 同步节奏

- 每天一端各推一次 `STATUS`（在 Issue 里回一行：今天做了什么、卡在哪）。
- 契约变更当天必须双方确认，否则以 main 上最后一版为准。
- 生产发布节奏：Studio 的界面合并后由 KeepOne 打 APK（包名不变，只能升版本号）。

## 6. 禁止事项

- 不许把 `kc_sso`、账号密码、上游 token 写进仓库或截图。
- 不许在前端做"下单/平仓/改单"按钮（哪怕 disabled）——文案也不要用"一键止损"。
- 不许把 mock 的演示数据当成真实分析结果展示给用户（`demo:true` 必须可见）。
