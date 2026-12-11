# KeepOne · MT5 只读助理（`code/` 独立构建说明）

## 1. 本地构建与产物（含单文件 `dist/preview.html`）

```bash
cd mt5-assistant/code
npm install
npm run lint          # tsc --noEmit
npm run build:app     # 纯生产构建（dist/ 无 QA 工具栏与设备框，部署线上用；加 ?qa=1 可按需开启）
npm run build:preview # 仅生成带 QA 壳的单文件评审产物 dist/preview.html
npm run build         # 同时产出纯生产 dist/ + 评审用 dist/preview.html
```

## 2. 联调 API Base 与同源代理说明（防跨域凭证报错）

客户端统一使用 `credentials: "include"` 携带 `kc_sso` Cookie。  
**切勿将 `VITE_MT5_API_BASE` 指向跨域的 `http://127.0.0.1:8787`**（Mock 若返回 `ACAO: *` 与 `Allow-Credentials: true` 会被浏览器 CORS 拦截，导致界面报连接异常）。

请走 **同源代理**：
1. 启动 Mock：`python3 ../mock/server.py --port 8787`
2. 启动前端：`npm run dev`（`vite.config.ts` 已把 `/api/*` 代理到 `http://127.0.0.1:8787`，`VITE_MT5_API_BASE` 保持留空走相对路径 `/api/mt5`）。

## 3. P0 修复清单（对应 PR #2 评审）

1. **独立可构建**：已提供 `package.json`、`tsconfig.json`、`tailwind.config.js`、`vite.config.ts`、`styles/tokens.css` 与单文件产物 `dist/preview.html`。
2. **设计令牌化**：所有颜色均收敛至 `styles/tokens.css` 的 `--kc-*` CSS 变量，业务 `.tsx/.ts` 文件零硬编码 `#HEX`。
3. **无障碍与减弱动画**：`styles/tokens.css` 与 `RiskSentinelView.tsx` 完整支持 `@media (prefers-reduced-motion: reduce)`（0ms 退化与静态红框），并在外部 QA 栏提供 `reduced-motion: ON/OFF` 一键验证切换；表单错误全部绑定 `aria-describedby` 与 `aria-invalid`。
4. **逐笔持仓上线**：`RiskSentinelView.tsx` 已接入 `GET /api/mt5/state?detail=1`（遵守 20 秒最小间隔冷却），真实展示 `positions.list[]`；`positions === null` 仅提示缓存省略而非「无持仓」。
5. **真 `kc_sso` 鉴权（契约 §5.5）**：登录/登出只依赖 `GET /api/auth/session` 与 `POST /api/auth/logout`；未登录默认跳转真站点 SSO 登录（`mock/demo-login` 仅在本地 `localhost` / 预览域出现，生产域名绝不渲染或调用）。
6. **7 语支持**：完整覆盖 `zh / en / ja / ko / vi / th / es` 七语言（见 `i18n.ts` 与 `UX_ARCHITECTURE_AND_COPY.md`）。
