---
name: ai-vision-product-factory
description: >-
  从一个创意想法到公网上线的 AI 视觉产品全自动化流水线。覆盖产品策划、
  前端代码生成、后端 Gemini 视觉大模型引擎搭建、Vercel + GCP WIF 无密钥
  安全部署四大阶段。当用户说"帮我做一个 AI 看图产品"、"做一个 AI 算命
  网站"、"做一个拍照分析的 H5"、"部署到 Vercel 并连接 GCP"等时触发。
  面向非专业开发者，每一步都有详细解释。
---

# 赛博算命工厂 · AI 视觉产品全链路自动化

## 概述

本技能将一个模糊的产品创意（如"帮我做个 AI 看手相的网站"），自动转化为一个完整的、部署在公网上的、安全调用 GCP Gemini 视觉大模型的 H5 Web 应用。

**核心能力**：
- 🎨 根据产品类型自动生成前端 H5 代码（支持多种 UI 风格）
- 🤖 自动搭建后端 Serverless Function，接入 Gemini 视觉大模型
- 🔒 自动配置 GCP Workload Identity Federation (WIF) 无密钥安全架构
- 🚀 自动部署到 Vercel 公网并验证

## 依赖

| 依赖项 | 用途 |
|--------|------|
| `gcloud` CLI | 配置 GCP Workload Identity Pool/Provider（需用户预装） |
| Node.js + npm | 后端运行时 |
| Git | 版本控制与 Vercel 部署触发 |
| Vercel 账号 | 托管平台（免费版即可） |
| GCP 项目 | Gemini API 所在平台（需启用 Vertex AI API 和计费） |

## 快速开始

对 AI 助手说：

> "帮我做一个 AI 看手相的 H5 网站，部署到公网上"

技能将自动启动四阶段流水线。

---

## 工作流

### 阶段一：产品策划（交互式，约 5 分钟）

#### 1.1 需求收集

向用户提问以明确以下信息（一次性问清，不要拆分多轮）：

```
请回答以下问题，我来帮你定制产品：

1. 产品类型是什么？
   a) AI 手相分析（拍手掌照片）
   b) AI 面相分析（拍面部照片）
   c) AI 颜值打分
   d) AI 宠物品种识别
   e) 自定义（请描述）

2. 变现模式？
   a) 每日免费1次 + 看广告解锁（推荐）
   b) 完全免费（引流用）
   c) 付费解锁深度报告

3. UI 风格偏好？
   a) 暗黑神秘风（红黑白配色，适合算命类）
   b) 冷淡治愈风（淡雅配色，适合面相类）
   c) 科技极简风（蓝白配色，适合颜值/识别类）
   d) 国潮温暖风（暖色调，适合运势类）

4. 项目名称？（英文，如 my-fortune-app）
```

#### 1.2 生成产品策划文档

根据用户回答，生成包含以下内容的 Markdown Artifact：
- 产品定义（一句话描述、目标用户、核心卖点）
- 用户流程图（Mermaid）
- AI 提示词设计（根据产品类型从 `references/prompt_templates.md` 中选取）
- 变现逻辑说明

**等待用户确认后再进入下一阶段。**

---

### 阶段二：代码生成（全自动，约 10 分钟）

#### 2.1 创建项目目录

在用户指定的路径下创建以下结构：

```
{project-name}/
├── index.html          # 产品首页/导航页
├── style.css           # 全局样式
├── {product}/          # 产品子目录（如 palm-reading/）
│   ├── index.html      # 产品主页面
│   ├── style.css       # 产品专属样式
│   └── app.js          # 前端交互逻辑
├── shared/
│   ├── quota.js        # 每日免费次数管理
│   ├── share.js        # 分享裂变逻辑
│   └── ad.js           # 广告位管理
├── api/
│   └── index.js        # 后端 Serverless Function（含 WIF 鉴权）
├── vercel.json         # Vercel 路由配置
├── package.json        # 依赖清单
└── .gitignore
```

#### 2.2 生成后端代码

**使用本技能 `templates/api_index_wif.js` 作为基础模板**，根据产品类型：
1. 注入对应的 AI 分析提示词（Prompt）
2. 配置对应的 API 路由端点
3. 保留完整的 WIF 鉴权层代码（`refreshCredentials` 函数）
4. 内置健康检查端点 `/api/health`
5. 内置诊断端点，在鉴权失败时返回环境变量存在性

> [!CAUTION]
> **绝对禁止**在生成的代码中硬编码任何 GCP 私钥或服务账号 JSON。
> 所有鉴权必须通过 `@vercel/oidc` + WIF 动态完成。

#### 2.3 生成前端代码

根据用户选择的 UI 风格生成前端代码：
- **暗黑神秘风**：黑色背景 + 红色强调色 + 白色文字 + 粒子动效
- **冷淡治愈风**：淡灰背景 + 水绿强调色 + SVG 信息图风格
- **科技极简风**：白色背景 + 蓝色渐变 + 数据看板风格
- **国潮温暖风**：暖色渐变背景 + 金色装饰 + 中国传统纹样

前端代码必须包含：
- 移动端适配（响应式布局）
- 拍照/上传图片功能
- AI 分析加载动画（制造期待感）
- 结果展示页面
- 分享海报生成功能（如选择了分享解锁变现模式）

#### 2.4 生成配置文件

- `vercel.json`：参考 `templates/vercel.json`
- `package.json`：参考 `templates/package.json`
- `.gitignore`：排除 `node_modules/`、`.env`、`.vercel/`

#### 2.5 向用户展示成果

生成代码后，向用户展示：
1. 项目文件树
2. 每个文件的一句话说明（解释为什么需要这个文件）
3. 下一步操作预告

---

### 阶段三：GCP + Vercel 部署（半自动，约 15 分钟）

> [!IMPORTANT]
> 这是最容易出错的阶段。必须严格按照以下步骤执行，**每一步都要向用户解释为什么**。

#### 3.1 前置检查

在开始部署前，执行以下检查：

```
需要确认以下信息才能开始部署：

1. 你的 GCP 项目 ID 是什么？（在 Google Cloud Console 首页可以看到）
2. 你的 Vercel 项目 slug 是什么？（在 Vercel 控制台 → Settings → General 中查看）
3. 你已经在 GCP 中启用了 Vertex AI API 吗？
4. 你已经安装了 gcloud CLI 吗？（在终端输入 gcloud --version 测试）
```

#### 3.2 GCP 侧配置

按顺序执行以下 gcloud 命令（每条命令前都要向用户解释其作用）：

**步骤 1：启用必要的 API**
```bash
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com aiplatform.googleapis.com --project={PROJECT_ID}
```
> 解释：开启 3 个 Google 云服务的大门——身份凭证服务、安全令牌服务、AI 平台服务。

**步骤 2：创建工作负载身份池**
```bash
gcloud iam workload-identity-pools create vercel-pool \
  --location="global" \
  --display-name="Vercel 部署身份池" \
  --project={PROJECT_ID}
```
> 解释：在 GCP 中创建一个"外来访客登记处"，用来登记从 Vercel 过来的访问请求。

**步骤 3：创建 OIDC 身份提供商**

> [!CAUTION]
> **这是最容易踩坑的一步！** Issuer URL 必须包含你的 Vercel 项目 slug。
> 正确格式：`https://oidc.vercel.com/{你的Vercel项目slug}`
> 错误格式：`https://oidc.vercel.com`（会导致 invalid_grant 错误）

```bash
gcloud iam workload-identity-pools providers create-oidc vercel-provider \
  --location="global" \
  --workload-identity-pool="vercel-pool" \
  --issuer-uri="https://oidc.vercel.com/{VERCEL_PROJECT_SLUG}" \
  --allowed-audiences="https://vercel.com/{VERCEL_PROJECT_SLUG}" \
  --attribute-mapping="google.subject=assertion.sub" \
  --project={PROJECT_ID}
```
> 解释：告诉 GCP "凡是出示来自 Vercel 项目的身份证的请求，我都认可"。Issuer URL 就是这张身份证的签发机构地址。

**步骤 4：创建服务账号**
```bash
gcloud iam service-accounts create vercel-api-sa \
  --display-name="Vercel API 服务账号" \
  --project={PROJECT_ID}
```
> 解释：创建一个"虚拟员工"，Vercel 的代码会"变身"为这个员工来使用 GCP 资源。

**步骤 5：授权服务账号使用 Vertex AI**
```bash
gcloud projects add-iam-policy-binding {PROJECT_ID} \
  --member="serviceAccount:vercel-api-sa@{PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"
```
> 解释：给这个虚拟员工发一张"AI 平台使用许可证"。

**步骤 6：允许 Vercel 冒充服务账号**
```bash
gcloud iam service-accounts add-iam-policy-binding \
  vercel-api-sa@{PROJECT_ID}.iam.gserviceaccount.com \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/{PROJECT_NUMBER}/locations/global/workloadIdentityPools/vercel-pool/*" \
  --project={PROJECT_ID}
```
> 解释：最关键的一步——正式授权"从 Vercel 来的、通过身份池验证的请求"可以变身为这个虚拟员工。

**步骤 7：获取项目编号**
```bash
gcloud projects describe {PROJECT_ID} --format="value(projectNumber)"
```
> 解释：获取 GCP 项目的数字编号，后续配置 Vercel 环境变量时需要。

#### 3.3 Vercel 侧配置

引导用户在 Vercel 控制台完成以下操作：

1. **开启 OIDC**：Settings → Security → Vercel OIDC Federation → Enable
2. **设置环境变量**（共 5 个）：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `GCP_PROJECT_ID` | 你的 GCP 项目 ID | 项目标识 |
| `GCP_PROJECT_NUMBER` | 步骤 7 获取的数字编号 | 项目编号 |
| `GCP_SERVICE_ACCOUNT_EMAIL` | `vercel-api-sa@{PROJECT_ID}.iam.gserviceaccount.com` | 虚拟员工的邮箱 |
| `GCP_WORKLOAD_IDENTITY_POOL_ID` | `vercel-pool` | 身份池 ID |
| `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID` | `vercel-provider` | 身份提供商 ID |

> 解释：把 GCP 侧的配置信息告诉 Vercel，这样后端代码运行时就知道去哪里换取临时通行证。

#### 3.4 Git 推送与部署

```bash
cd {project-dir}
git init
git add .
git commit -m "feat: AI vision product initial deployment"
# 用户需要先在 Vercel 控制台关联 Git 仓库
git push
```

---

### 阶段四：验证与交付（全自动，约 2 分钟）

#### 4.1 健康检查

部署完成后，自动访问 `https://{domain}/api/health` 验证：
- API 可达性
- 环境变量完整性
- OIDC Token 获取能力

#### 4.2 生成交付报告

生成最终的 Walkthrough Artifact，包含：
- 产品访问 URL
- 架构示意图
- 环境变量清单
- 后续运维指南：
  - 如何更新 AI 提示词
  - 如何查看 Vercel 日志
  - 如何更新部署

---

## 常见错误速查

| 错误信息 | 原因 | 解法 |
|---------|------|------|
| `Could not load the default credentials` | OIDC Token 获取失败或 WIF 配置缺失 | 检查 5 个 Vercel 环境变量是否全部设置 |
| `invalid_grant: The issuer in ID Token does not match` | OIDC Provider 的 Issuer URL 不包含 Vercel 项目 slug | 重新创建 Provider，Issuer 设为 `https://oidc.vercel.com/{slug}` |
| `PERMISSION_DENIED` | 服务账号缺少 Vertex AI 权限 | 运行步骤 5 授予 `roles/aiplatform.user` |
| `404 Not Found` on API routes | `vercel.json` 路由配置缺失 | 确保 `vercel.json` 包含 `/api/(.*)` → `/api/index.js` 的重写规则 |
| 前端显示"网络请求失败" | API 基础路径错误（仍指向 localhost） | 将前端代码中的 API 地址改为相对路径 `/api/...` |
| `Model not found` | Gemini 模型名称与 SDK 版本不兼容 | 使用已验证的模型名：`gemini-3.1-flash-lite` |

## 常见陷阱

1. **不要用根路径 Issuer**：GCP OIDC Provider 的 Issuer URL 必须是 `https://oidc.vercel.com/{project-slug}`，不能是 `https://oidc.vercel.com`。这是导致 90% 部署失败的元凶。
2. **不要硬编码密钥**：永远不要将 GCP Service Account JSON 私钥存入代码或环境变量。这既不安全，也会在 Serverless 环境中出问题。
3. **不要忘记 Redeploy**：在 Vercel 中修改环境变量后，必须手动触发 Redeploy 才能生效，不会自动更新。
