# 真后端实现（只读参考）

`mt5assist.py` 是生产实际在跑的 FastAPI 模块，挂在 KeepOne billing 进程里：

- 路由：`/api/mt5/test|bind|binding|state|unbind` + `/api/ai/hermes-route`
- 鉴权：`require_user_or_sso`（kc_sso Cookie；内部调用可走 X-User-Email）
- 绑定：`mt5_account` 表（`permission=readonly`），密码走 600 文件，不入库
- 上游：MT5 只读校验服务（`MT5_ASSIST_URL` / `MT5_ASSIST_TOKEN`，只从环境变量读）
- 阈值：`MT5_SL_LIMIT_USD` / `MT5_TP_TARGET_USD` / `MT5_TP_GIVEBACK` / `MT5_DD_LIMIT_PCT`
- 限流：进程内 10 次/10 分钟/（用户+账号），超限 429 + `Retry-After`
- `/state` 90 秒缓存（省上游配额），缓存窗口内 `positions` 为 `null`

## 部署（KeepOne 内部，Studio 不用管）

代码在容器镜像里，改完 `docker cp` 进 billing 容器再 restart：
`deploy-billing-proxy-1`（00001.hk）/ `keepone-billing-1`（keepone.win）。
新增路由要在 `main.py` 里 `include_router`，并把 `/api/mt5/`、`/api/ai/` 加进 nginx 转发前缀
（00001 是逐前缀白名单，keepone.win 走 `/api/` 通配）。

## 不在本仓库的东西

上游 token、demo 账号密码、服务器地址、修 keystore、推送凭据 —— 都不进仓库。
需要联调真实账号时由 KeepOne 在 Issue 里给出一次性测试凭据（明文不进 git）。
