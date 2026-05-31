# 🔮 小小东算命馆 (AI Fortune Teller)

这是一个基于 **Google Gemini 视觉大模型** 和 **Vercel Serverless** 构建的 AI 视觉算命 Web 应用。项目内原生集成了零密钥的 GCP WIF (Workload Identity Federation) 安全鉴权架构。

## ✨ 核心特性

- **✋ AI 手相分析**：上传手掌照片，Gemini 大模型自动读取生命线、事业线等特征，生成结构化分析和建议。
- **👤 AI 面相分析**：基于面部图像特征，分析健康、福泽与运势走向。
- **🔒 极简安全架构**：彻底摒弃传统的 Service Account 私钥文件，采用 Vercel OIDC 结合 GCP WIF 机制，实现公网零密钥安全访问 AI 大模型。
- **🚀 开箱即用的自动化资产**：项目内直接沉淀了基于该项目总结出的“AI 视觉流水线全自动生成技能”与“深度复盘模板”。

## 📁 目录结构

```text
xiaoxiaodong-fortune/
├── api/                # Vercel Serverless 后端 API (Node.js)
│   └── index.js        # 核心逻辑：OIDC 动态鉴权 + Gemini 模型调用
├── face-reading/       # 面相分析前端页面 (HTML/CSS/JS)
├── palm-reading/       # 手相分析前端页面 (HTML/CSS/JS)
├── shared/             # 前端共享逻辑 (配额、分享、广告位预留)
├── skills/             # 🛠️ 衍生自动化技能资产
│   ├── ai-vision-product-factory/  # 一键生成类似 AI 产品的脚手架技能
│   └── post-mortem-generator/      # 强制输出高标准复盘报告的 AI 技能
├── docs/               # 📄 项目文档
│   └── post_mortem.md  # 本项目从零到一的深度踩坑复盘报告
├── 一键上传GitHub.py    # 绕过本地环境限制的极客版推送脚本
└── vercel.json         # Vercel 路由配置
```

## 🛠️ 技术栈

- **前端**：Vanilla HTML / CSS / JavaScript (极简轻量，零构建成本)
- **后端**：Node.js + Express (部署于 Vercel Serverless Functions)
- **AI 引擎**：Google `gemini-3.1-flash-lite`
- **认证**：`@vercel/oidc` + GCP IAM Workload Identity Pool

## 🚀 本地运行与部署

### 1. 本地调试
确保已安装 Node.js，在项目根目录执行：
```bash
npm install
npm start
```
*注：本地调试需在 `.env` 中配置旧版 Google 凭证。*

### 2. Vercel 一键部署 (WIF 模式)
在 Vercel 中导入该项目，并配置以下 5 个必须的环境变量：
- `GCP_PROJECT_ID`
- `GCP_PROJECT_NUMBER`
- `GCP_SERVICE_ACCOUNT_EMAIL`
- `GCP_WORKLOAD_IDENTITY_POOL_ID`
- `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID`

配置完成后触发 Redeploy，应用将自动获得短效令牌，实现安全调用。详细排障请见 `skills/` 下的参考文档。

---
*本项目衍生于「赛博算命工厂」探索实验。详细的踩坑与技术架构演进请参阅 `docs/post_mortem.md`。*
