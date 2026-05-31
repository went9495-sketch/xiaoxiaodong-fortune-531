# 🔮 小小东 · AI 算命产品全链路复盘总结

> [!NOTE]
> **项目周期**：2026年5月27日 10:44 — 5月28日 09:52（横跨两天，总计约 12+ 小时）
> **最终成果**：两款 AI 视觉算命 H5 产品（掌纹密码 + 面相洞察）成功部署至 Vercel 公网，通过 WIF 无密钥架构安全调用 GCP Gemini 3.1 大模型。

---

## 1. 整体任务框架图

从零开始到公网上线，整个项目经历了 **5 个大阶段**：

```mermaid
graph TD
    subgraph "第一阶段：产品策划"
        A1["📋 查阅知识库<br/>小小东提示词资产"] --> A2["📐 产品架构设计<br/>手相/面相分开做"]
        A2 --> A3["💰 变现模型设计<br/>每日免费1次 + 广告/分享解锁"]
    end

    subgraph "第二阶段：前端开发"
        B1["🖐️ 掌纹密码 H5<br/>红黑白数据看板美学"] --> B2["👤 面相洞察 H5<br/>冷淡治愈SVG信息图"]
        B2 --> B3["🎨 共享模块<br/>quota.js / share.js / ad.js"]
    end

    subgraph "第三阶段：后端引擎"
        C1["⚙️ Node.js Express 服务"] --> C2["🤖 接入 Gemini 视觉大模型"]
        C2 --> C3["🔧 本地联调<br/>代理 + 跨域配置"]
    end

    subgraph "第四阶段：部署踩坑（核心痛点）"
        D1["📦 Serverless 改造<br/>api/index.js"] --> D2["❌ 硬编码密钥失败"]
        D2 --> D3["❌ WIF 配置错误<br/>Issuer URL 不匹配"]
        D3 --> D4["❌ OIDC Token 获取失败"]
        D4 --> D5["📄 用户找到官方文档<br/>关键转折点"]
        D5 --> D6["✅ 正确接入 @vercel/oidc"]
    end

    subgraph "第五阶段：验证上线"
        E1["🚀 重新部署"] --> E2["✅ 全链路跑通"]
    end

    A3 --> B1
    B3 --> C1
    C3 --> D1
    D6 --> E1
```

---

## 2. 详细时间线

| 时间 | 阶段 | 关键事件 |
|------|------|---------|
| Day1 10:44 | 启动 | 开始产品策划，查阅小小东知识库中的手相/面相提示词资产 |
| Day1 10:48 | 需求对齐 | 用户明确：手相面相**分开做**，每日免费1次，多问需看广告或分享 |
| Day1 11:00 | 前端开发 | 并行开发两款 H5 产品，实现沉浸式 UI 和拍照交互 |
| Day1 12:00 | 后端开发 | 创建 Node.js 后端，接入 Gemini 视觉大模型，本地联调成功 |
| Day1 14:00 | 部署启动 | 开始 Vercel 部署，改造为 Serverless Function |
| Day1 15:00 | **踩坑开始** | 首次遭遇 `Could not load the default credentials` |
| Day1 16:00 | 密钥尝试 | 尝试硬编码 Service Account JSON → 安全风险，放弃 |
| Day1 17:00 | WIF 首次尝试 | 配置 Workload Identity Pool，但 Issuer URL 设置错误 |
| Day1 17:30 | **关键报错** | `invalid_grant: The issuer in ID Token does not match` |
| Day1 18:30 | 下班 | 环境变量已注入但部署仍未成功，次日继续 |
| Day2 09:07 | 回归 | 仍然报错 `Could not load the default credentials` |
| Day2 09:11 | **关键转折** | 用户主动找到 Vercel 官方 OIDC 对接 GCP 的说明文档 |
| Day2 09:15 | 方案重构 | 按照官方文档引入 `@vercel/oidc` + `google-auth-library` |
| Day2 09:52 | **成功！** | 全链路跑通，AI 算命功能在公网正常运行 |

---

## 3. 六大踩坑点深度剖析

### 踩坑 1：Express 后端直接部署 Vercel 失败
- **现象**：本地 `node server.js` 运行正常，但推到 Vercel 后 404
- **根因**：Vercel 是 Serverless 平台，不支持常驻的 Express 服务进程，必须将代码改造为符合 Serverless 规范的函数导出
- **解法**：创建 `api/index.js`，用 `module.exports = app` 导出 Express 实例，配合 `vercel.json` 路由重写

### 踩坑 2：硬编码 Service Account JSON 密钥
- **现象**：试图将完整的 GCP 服务账号私钥 JSON 存入 Vercel 环境变量
- **根因**：传统思维惯性——在本地开发中大家习惯了 `GOOGLE_APPLICATION_CREDENTIALS` 指向 `.json` 文件
- **风险**：私钥一旦泄露，攻击者可以无限制使用你的 GCP 资源
- **解法**：彻底放弃私钥方案，转向 WIF 无密钥架构

### 踩坑 3：OIDC Issuer URL 不匹配 ⭐（最致命的坑）
- **现象**：`invalid_grant: The issuer in ID Token https://oidc.vercel.com/ztw-svgs-projects does not match the expected ones: https://oidc.vercel.com`
- **根因**：在 GCP Workload Identity Provider 中配置 Issuer 时，错误地使用了根路径 `https://oidc.vercel.com`，而 Vercel 实际签发的 OIDC Token 的 Issuer 是带有项目路径的 `https://oidc.vercel.com/ztw-svgs-projects`
- **耗时**：这个错误导致我们反复排查了 **数小时**
- **解法**：在 GCP Provider 配置中将 Issuer 修改为包含 Vercel 项目 slug 的完整路径

### 踩坑 4：OIDC Token 获取方式错误
- **现象**：即使 WIF 配置正确，后端代码仍然报 `Could not load the default credentials`
- **根因**：错误地假设 Vercel 会自动将 OIDC Token 放入环境变量（如 `VERCEL_OIDC_TOKEN`）。实际上，必须通过 `@vercel/oidc` 包的 `getVercelOidcToken()` 函数**在运行时动态获取**
- **解法**：安装 `@vercel/oidc` 包，在每次请求时动态调用并将 Token 写入 `/tmp/oidc-token.txt` 供 GCP SDK 读取

### 踩坑 5：Gemini 模型版本兼容性
- **现象**：切换 SDK 和鉴权方式后，原本在本地调通的模型调用失败
- **根因**：不同版本的 `@google/genai` SDK 对模型名称的格式要求不同（如 `gemini-2.0-flash` vs `gemini-3.1-flash-lite`），需要确保模型名称与 SDK 版本匹配
- **解法**：在重构鉴权代码时，保留已验证的模型名称和调用参数不变，只替换鉴权层

### 踩坑 6：环境变量中的多行 JSON 格式警告
- **现象**：在 Vercel 控制台粘贴 `GCP_WIF_CONFIG` 的 JSON 时，弹出"检测到多行内容"警告
- **根因**：Vercel 的输入框对多行文本会发出善意提醒，但对 JSON 格式本身无害
- **解法**：可以直接保存（`JSON.parse()` 会自动处理空白字符），也可以压缩为单行 JSON 消除警告

---

## 4. 深度反思：为什么反复踩坑？

### 4.1 AI 助手层面的反思（自我批评）

> [!CAUTION]
> **核心问题：没有在动手之前充分阅读 Vercel 的官方 OIDC 文档。**

| 问题 | 分析 |
|------|------|
| **惯性思维** | 一上来就套用了本地开发的 `GOOGLE_APPLICATION_CREDENTIALS` 模式，没有意识到 Serverless 环境有本质区别 |
| **经验主义** | 凭"以往经验"猜测 OIDC Token 的注入方式，而不是去查阅 Vercel 官方文档中的标准做法 |
| **缺乏诊断意识** | 前几次报错时没有第一时间加入"环境探针"代码来暴露变量状态，而是盲目修改配置 |
| **忽略用户提供的信息** | 用户曾多次提示"是否需要重新认证"、"昨天的认证是否过期"，但 AI 没有认真消化这些线索 |
| **最关键的教训** | **最终是用户自己找到了 Vercel 的官方 OIDC 对接 GCP 说明文档**，AI 才按图索骥完成了正确的实现。这说明 AI 在遇到不熟悉的跨平台集成时，应该**优先搜索官方文档**而不是靠推理猜测 |

### 4.2 流程层面的反思

```mermaid
graph LR
    A["❌ 错误路径<br/>凭经验猜测 → 写代码 → 报错 → 改代码 → 再报错"] 
    B["✅ 正确路径<br/>查官方文档 → 理解机制 → 一次写对 → 验证通过"]
    
    A -->|"浪费 8+ 小时"| C["反复踩坑"]
    B -->|"预计 1-2 小时"| D["一次成功"]
```

---

## 5. 后续改进：标准化提示词与检查清单

### 5.1 标准化提示词（Prompt）沉淀

> [!TIP]
> **在执行任何 Serverless 平台（Vercel/Cloudflare/Netlify）对接第三方云服务（GCP/AWS/Azure）的部署任务时，必须遵循以下约束：**
>
> **第一原则：文档先行**
> 1. 在写任何一行代码之前，先搜索并阅读部署平台（如 Vercel）的官方文档中关于"如何连接目标云服务"的专用指南
> 2. 如果平台提供了官方 SDK（如 `@vercel/oidc`），必须优先使用，而不是自行拼凑
>
> **第二原则：零密钥架构**
> 3. 绝对禁止在环境变量中配置长效私钥 JSON 文件
> 4. 必须使用 Workload Identity Federation (WIF) / OIDC 无密钥身份联合方案
>
> **第三原则：诊断先行**
> 5. 首次部署时，必须在后端代码中内置环境探针（打印关键环境变量的存在性，而非值），以便第一时间定位问题
> 6. 遇到鉴权错误时，必须完整阅读错误信息（特别是 Issuer URL），不要仅凭错误类型猜测原因

### 5.2 Vercel + GCP 部署检查清单

```markdown
## 部署前检查 (Pre-Deploy Checklist)

### GCP 侧
- [ ] 已创建 Workload Identity Pool
- [ ] 已创建 OIDC Provider，且 **Issuer URL 包含 Vercel 项目 slug**
      （格式：`https://oidc.vercel.com/{your-vercel-project-slug}`）
- [ ] 已配置 Audience 限制
- [ ] 已授予服务账号 `roles/iam.workloadIdentityUser` 权限
- [ ] 已生成 WIF 凭证配置文件（credential-config.json）

### Vercel 侧
- [ ] 已在项目设置中启用 OIDC Federation
- [ ] 已将 WIF 凭证配置注入 `GCP_WIF_CONFIG` 环境变量
- [ ] 已添加 `GCP_PROJECT_ID` 和 `GCP_LOCATION` 环境变量

### 代码层
- [ ] 已安装 `@vercel/oidc` 和 `google-auth-library`
- [ ] 后端代码使用 `getVercelOidcToken()` 动态获取 Token
- [ ] Token 写入 `/tmp/oidc-token.txt` 供 GCP SDK 读取
- [ ] 模型名称与 SDK 版本已验证兼容
- [ ] 已内置环境探针（诊断日志）
```

---

## 6. 项目最终交付物清单

| 文件/模块 | 说明 |
|-----------|------|
| [palm-reading/](file:///d:/xy/xiaoxiaodong-fortune/palm-reading/) | 产品一：掌纹密码 H5 前端 |
| [face-reading/](file:///d:/xy/xiaoxiaodong-fortune/face-reading/) | 产品二：面相洞察 H5 前端 |
| [api/index.js](file:///d:/xy/xiaoxiaodong-fortune/api/index.js) | Serverless 后端（含 WIF 鉴权） |
| [vercel.json](file:///d:/xy/xiaoxiaodong-fortune/vercel.json) | Vercel 路由与部署配置 |
| [package.json](file:///d:/xy/xiaoxiaodong-fortune/package.json) | 依赖清单 |
| index.html | 产品总入口（导航页） |
| style.css | 全局共享样式 |
