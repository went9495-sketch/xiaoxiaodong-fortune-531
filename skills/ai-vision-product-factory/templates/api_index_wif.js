// ============================================================
// AI 视觉产品 · Vercel Serverless 后端模板
// 包含完整的 WIF 无密钥鉴权 + Gemini 视觉大模型调用
// ============================================================
// 使用方法：将 {PRODUCT_PROMPTS} 和 {PRODUCT_ROUTES} 替换为实际内容

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');
const { getVercelOidcToken } = require('@vercel/oidc');

const app = express();
app.use(cors({
    origin: '*',
    methods: ['POST', 'GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json({ limit: '10mb' }));

// ============================================================
// 认证层：Vercel OIDC + GCP WIF 无密钥架构
// 使用 5 个独立环境变量，在运行时动态拼装 WIF 配置
// ============================================================
const GCP_PROJECT_ID = process.env.GCP_PROJECT_ID;
const GCP_PROJECT_NUMBER = process.env.GCP_PROJECT_NUMBER;
const GCP_SERVICE_ACCOUNT_EMAIL = process.env.GCP_SERVICE_ACCOUNT_EMAIL;
const GCP_WORKLOAD_IDENTITY_POOL_ID = process.env.GCP_WORKLOAD_IDENTITY_POOL_ID;
const GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID = process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;

/**
 * 在每次请求前，动态刷新 OIDC Token 并设置 ADC 环境变量。
 * 
 * 工作原理：
 * 1. 调用 @vercel/oidc 获取 Vercel 签发的短效 JWT Token
 * 2. 将 Token 写入 /tmp/oidc-token.txt（Serverless 的临时文件系统）
 * 3. 动态生成 WIF 配置 JSON，指向这个临时文件
 * 4. 设置 GOOGLE_APPLICATION_CREDENTIALS 环境变量，让 Google SDK 自动发现凭证
 * 
 * 这样就实现了"零密钥"访问 GCP——代码中没有任何私钥，
 * 只有一个在运行时由 Vercel 平台动态生成的短效令牌。
 */
async function refreshCredentials() {
    if (GCP_PROJECT_NUMBER && GCP_SERVICE_ACCOUNT_EMAIL && 
        GCP_WORKLOAD_IDENTITY_POOL_ID && GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID) {
        
        // 第一步：从 Vercel 拿到实时的短效令牌
        const token = await getVercelOidcToken();
        fs.writeFileSync('/tmp/oidc-token.txt', token);

        // 第二步：动态拼装 WIF 配置文件（和 gcloud 生成的格式完全一致）
        const wifConfig = {
            type: "external_account",
            audience: `//iam.googleapis.com/projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/${GCP_WORKLOAD_IDENTITY_POOL_ID}/providers/${GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID}`,
            subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
            token_url: "https://sts.googleapis.com/v1/token",
            service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${GCP_SERVICE_ACCOUNT_EMAIL}:generateAccessToken`,
            credential_source: {
                file: "/tmp/oidc-token.txt",
                format: { type: "text" }
            }
        };
        fs.writeFileSync('/tmp/wif-config.json', JSON.stringify(wifConfig));

        // 第三步：设置 Google 官方 ADC 环境变量，SDK 会自动读取
        process.env.GOOGLE_APPLICATION_CREDENTIALS = '/tmp/wif-config.json';
        console.log('[Auth] OIDC Token refreshed, WIF config written to /tmp');
        return 'wif';
    }

    return 'none';
}

/**
 * 创建 GoogleGenAI 实例
 * WIF 模式下不传 credentials，让 SDK 自动从 ADC 读取
 */
function createAIClient() {
    return new GoogleGenAI({
        vertexai: true,
        project: GCP_PROJECT_ID,
        location: 'global'
    });
}

// ============================================================
// 健康检查端点（内置诊断能力）
// ============================================================
app.get('/api/health', async (req, res) => {
    const diagnostics = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        env: {
            hasProjectId: !!GCP_PROJECT_ID,
            hasProjectNumber: !!GCP_PROJECT_NUMBER,
            hasServiceAccount: !!GCP_SERVICE_ACCOUNT_EMAIL,
            hasPoolId: !!GCP_WORKLOAD_IDENTITY_POOL_ID,
            hasProviderId: !!GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
        }
    };

    // 检查是否所有环境变量都已设置
    const allSet = Object.values(diagnostics.env).every(v => v === true);
    if (!allSet) {
        diagnostics.status = 'error';
        diagnostics.message = '部分环境变量未设置，请检查 Vercel Environment Variables';
    }

    res.json(diagnostics);
});

// ============================================================
// {PRODUCT_PROMPTS} - 在此处插入产品特定的 Prompt 模板
// ============================================================
// 示例（手相分析）：
// const ANALYSIS_PROMPT = `你是一个中国传统相法大师...`;

// ============================================================
// {PRODUCT_ROUTES} - 在此处插入产品特定的 API 路由
// ============================================================
// 示例：
// app.post('/api/analyze/palm', async (req, res) => { ... });

// ============================================================
// 通用图片分析路由模板（可直接使用或作为参考）
// ============================================================
app.post('/api/analyze', async (req, res) => {
    try {
        const authMode = await refreshCredentials();
        if (authMode === 'none') {
            return res.status(500).json({
                success: false,
                error: '【诊断】未检测到任何认证配置。请检查 Vercel 环境变量。',
                debug: {
                    hasProjectNumber: !!GCP_PROJECT_NUMBER,
                    hasServiceAccount: !!GCP_SERVICE_ACCOUNT_EMAIL,
                    hasPoolId: !!GCP_WORKLOAD_IDENTITY_POOL_ID,
                    hasProviderId: !!GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
                }
            });
        }

        const ai = createAIClient();
        const { imageBase64, prompt } = req.body;
        if (!imageBase64) return res.status(400).json({ error: '未提供图片' });

        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                prompt || '请分析这张图片',
                { inlineData: { data: base64Data, mimeType: 'image/jpeg' } }
            ],
            config: { temperature: 0.2 }
        });

        let text = response.text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
            const data = JSON.parse(text);
            res.json({ success: true, data });
        } catch {
            res.json({ success: true, data: { rawText: text } });
        }

    } catch (error) {
        console.error('[Error] 分析失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Vercel Serverless Function 导出
module.exports = app;
