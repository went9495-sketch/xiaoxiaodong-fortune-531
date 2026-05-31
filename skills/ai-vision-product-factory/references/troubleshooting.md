# 常见报错与解法速查表

## 1. `Could not load the default credentials`

**频率**：最常见的错误，占 70% 部署失败案例

**可能原因（按概率排序）**：
1. Vercel 环境变量未设置或不完整 → 检查 5 个变量是否全部存在
2. 设置环境变量后未 Redeploy → 手动触发重新部署
3. 代码中未调用 `getVercelOidcToken()` → 检查 `@vercel/oidc` 是否正确引入
4. OIDC Federation 未在 Vercel 项目中启用 → Settings → Security → Enable

**诊断方法**：
访问 `https://{你的域名}/api/health`，查看返回的 JSON 中哪些环境变量为 `false`。

---

## 2. `invalid_grant: The issuer in ID Token does not match`

**频率**：第二常见，占 20% 部署失败案例

**根因**：GCP OIDC Provider 配置的 Issuer URL 与 Vercel 实际签发的 Token 中的 Issuer 不一致。

**解法**：
```bash
# 删除旧的 Provider
gcloud iam workload-identity-pools providers delete vercel-provider \
  --location="global" \
  --workload-identity-pool="vercel-pool" \
  --project={PROJECT_ID}

# 重新创建，注意 Issuer URL 必须包含项目 slug
gcloud iam workload-identity-pools providers create-oidc vercel-provider \
  --location="global" \
  --workload-identity-pool="vercel-pool" \
  --issuer-uri="https://oidc.vercel.com/{VERCEL_PROJECT_SLUG}" \
  --allowed-audiences="https://vercel.com/{VERCEL_PROJECT_SLUG}" \
  --attribute-mapping="google.subject=assertion.sub" \
  --project={PROJECT_ID}
```

**如何找到正确的 slug**：
- 打开 Vercel 控制台 → 你的项目 → Settings → General
- 在 "Project Name" 下方可以看到项目 slug

---

## 3. `PERMISSION_DENIED: Permission 'aiplatform.endpoints.predict' denied`

**根因**：服务账号没有 Vertex AI 使用权限。

**解法**：
```bash
gcloud projects add-iam-policy-binding {PROJECT_ID} \
  --member="serviceAccount:vercel-api-sa@{PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"
```

---

## 4. `404 Not Found` (API 路由)

**根因**：`vercel.json` 缺失或路由重写配置错误。

**解法**：确保项目根目录有 `vercel.json`，内容包含：
```json
{
  "version": 2,
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index.js" }
  ]
}
```

---

## 5. 前端显示"网络请求失败，请确保本地服务器已启动"

**根因**：前端代码中的 API 地址仍然指向 `http://localhost:3000`。

**解法**：将所有 API 调用地址改为相对路径：
```javascript
// ❌ 错误
fetch('http://localhost:3000/api/analyze/palm', ...)

// ✅ 正确
fetch('/api/analyze/palm', ...)
```

---

## 6. `Model not found` 或 `models/xxx is not found`

**根因**：Gemini 模型名称与 `@google/genai` SDK 版本不兼容。

**已验证可用的模型名**：
- `gemini-3.1-flash-lite`（快速、低成本，推荐）
- `gemini-2.0-flash`（通用）

**解法**：在 `ai.models.generateContent()` 调用中使用上述已验证的模型名。

---

## 7. Vercel 环境变量粘贴时出现"多行内容"警告

**结论**：这是无害的善意提醒，可以直接忽略并保存。

**原因**：Vercel 的输入框检测到了换行符，善意提醒你"是不是多复制了？"但对 JSON 格式的环境变量来说完全无影响。

**如果你是完美主义者**：可以将 JSON 压缩为单行再粘贴。
