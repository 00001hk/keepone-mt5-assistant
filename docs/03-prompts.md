# KeepOne · MT5 Assistant — 提示词与设计说明

## 一、 AI 助理形象生图提示词（无眼无口 Logo 感官化）

### 英文提示词
> Based on the uploaded isometric hexagonal logo with the central "1" in Google brand colors (blue #4285F4, red #EA4335, yellow #FBBC05, green #34A853), transform it into a sleek, friendly, sentient Google-style AI assistant avatar on a pure clean white background (#FFFFFF). Keep the exact isometric 3D hexagonal cube frame and the central vertical "1" core, but give it subtle anthropomorphic posture and sensory presence WITHOUT any eyes, mouth, or facial features. Give the central "1" pillar a gentle, intelligent tilt as if listening and perceiving, surrounded by soft floating translucent light rings, subtle four-color Gemini-style ambient glow, and tiny floating geometric voxel particles that react like sensory antennae. Clean Google Material Design 3 aesthetic, soft studio global illumination, smooth matte and frosted glass textures, ultra-minimalist, centered composition, UI asset ready.

### 中文提示词
> 基于上传的 Google 四色（蓝、红、黄、绿）等轴测立体六边形及中心数字“1”的 Logo，将其升级为一个极具生命力与感知力的 Google 风格 AI 助理形象，纯白干净背景（#FFFFFF）。严格保留六边形立体色块框架与中心立体“1”的核心造型，绝对不要画眼睛、嘴巴或任何五官。通过几何形态赋予它拟人化的感官神态：中心的“1”微微前倾仿佛正在倾听与感知，六边形外围环绕着柔和的半透明 Google 四色光晕波纹、悬浮微光粒子和类似 Gemini 呼吸灯的动态光环，像具有听觉和视觉感知的智能体。Google Material 3 极简设计美学，柔和棚拍漫反射光效，细腻哑光与磨砂玻璃质感，居中构图，适合作为手机 App 核心交互形象。

## 二、 架构与落地说明
- 前端通过 `kc_sso` 与 `https://keepone.win/api/mt5/*` 对接，保持「只提醒 · 不下单 · 不托管资金」的产品边界。
- 多个 Hermes 分析机器人部署在服务端，负责截图识别、风险说明与每日复盘分析；规则可实时热更新，无需频繁重新打包发布手机 App。
- 在 Google Studio 中可先开启 Demo 模拟模式验证风险三色报警（绿/紫/红）、桌边哨兵模式与错误码中文提示，再对接真实服务端接口。
