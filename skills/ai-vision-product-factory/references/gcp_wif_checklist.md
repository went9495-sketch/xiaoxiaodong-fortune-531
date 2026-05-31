# GCP WIF 部署检查清单

部署前逐项检查，全部 ✅ 才能保证一次部署成功。

---

## GCP 侧配置

- [ ] GCP 项目已启用计费
- [ ] 已启用 API：`iamcredentials.googleapis.com`、`sts.googleapis.com`、`aiplatform.googleapis.com`
- [ ] 已创建 Workload Identity Pool（如 `vercel-pool`）
- [ ] 已创建 OIDC Provider（如 `vercel-provider`）
- [ ] **OIDC Provider 的 Issuer URL 包含 Vercel 项目 slug**
  - ✅ 正确：`https://oidc.vercel.com/ztw-svgs-projects`
  - ❌ 错误：`https://oidc.vercel.com`
- [ ] 已创建服务账号（如 `vercel-api-sa@{PROJECT_ID}.iam.gserviceaccount.com`）
- [ ] 服务账号已被授予 `roles/aiplatform.user` 角色
- [ ] 身份池已被授权模拟服务账号（`roles/iam.workloadIdentityUser`）
- [ ] 已获取项目编号（Project Number，纯数字）

## Vercel 侧配置

- [ ] 已在项目 Settings → Security 中启用 OIDC Federation
- [ ] 已设置环境变量 `GCP_PROJECT_ID`
- [ ] 已设置环境变量 `GCP_PROJECT_NUMBER`（纯数字）
- [ ] 已设置环境变量 `GCP_SERVICE_ACCOUNT_EMAIL`
- [ ] 已设置环境变量 `GCP_WORKLOAD_IDENTITY_POOL_ID`
- [ ] 已设置环境变量 `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID`
- [ ] 设置环境变量后已触发 **Redeploy**（修改变量不会自动重新部署！）

## 代码层

- [ ] `package.json` 包含 `@vercel/oidc` 和 `@google/genai` 依赖
- [ ] `api/index.js` 使用 `getVercelOidcToken()` 动态获取 Token
- [ ] Token 写入 `/tmp/oidc-token.txt`
- [ ] WIF 配置动态拼装并写入 `/tmp/wif-config.json`
- [ ] 设置了 `process.env.GOOGLE_APPLICATION_CREDENTIALS = '/tmp/wif-config.json'`
- [ ] 前端 API 调用使用相对路径（`/api/...`），不是 `http://localhost:3000/api/...`
- [ ] `vercel.json` 包含 `/api/(.*)` → `/api/index.js` 的路由重写
- [ ] 已内置 `/api/health` 健康检查端点
