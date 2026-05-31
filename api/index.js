require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const auth = require('../vercel-gemini-auth');

const app = express();
app.use(cors({
    origin: '*',
    methods: ['POST', 'GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json({ limit: '10mb' }));

// ============================================================
// 请求限流：防止API滥用
// ============================================================
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 10, // 最多10次请求
    message: { success: false, error: '请求过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

// ============================================================
// Prompt 模板
// ============================================================
const PALM_PROMPT = `你是一个中国传统相法大师。请基于用户上传的手掌图像进行分析。
核心任务：从这只手中读出与用户问题相关的命运线索。
用户问题：{question}

请务必按以下JSON格式严格输出（不要输出任何其他多余文本，不要使用markdown包裹JSON）：
{
  "conclusion": "包含 HTML 标签的单句结论，如：主事业中段发力，宜<span class='highlight'>深耕专业</span>",
  "reason": "为什么这样判断的一句话摘要",
  "evidences": [
    { "loc": "手掌位置，如：生命线", "feat": "特征描述", "m": "相法解读意义" }
  ],
  "advice": [
    "行动建议1",
    "趋势提醒2"
  ]
}
注意：必须返回合法的JSON字符串，最多提供3个evidences。`;

const FACE_PROMPT = `你是一个中国传统相法大师。请基于用户上传的面部图像进行分析。
用户问题：{question}

请务必按以下JSON格式严格输出（不要输出任何其他多余文本，不要使用markdown包裹JSON）：
{
  "conclusion": "综合判定与预警，如：官禄宫饱满，上升空间明确。建议：稳住节奏。",
  "evidences": [
    { "loc": "面部位置，如：印堂/命宫", "feat": "特征描述", "meaning": "相法解读意义" }
  ]
}
注意：必须返回合法的JSON字符串，最多提供3个evidences。`;

// ============================================================
// responseSchema：确保 AI 输出结构化 JSON
// ============================================================
const PALM_SCHEMA = {
    type: 'object',
    properties: {
        conclusion: { type: 'string' },
        reason: { type: 'string' },
        evidences: {
            type: 'array',
            maxItems: 3,
            items: {
                type: 'object',
                properties: {
                    loc: { type: 'string' },
                    feat: { type: 'string' },
                    m: { type: 'string' }
                },
                required: ['loc', 'feat', 'm']
            }
        },
        advice: { type: 'array', items: { type: 'string' } }
    },
    required: ['conclusion', 'reason', 'evidences', 'advice']
};

const FACE_SCHEMA = {
    type: 'object',
    properties: {
        conclusion: { type: 'string' },
        evidences: {
            type: 'array',
            maxItems: 3,
            items: {
                type: 'object',
                properties: {
                    loc: { type: 'string' },
                    feat: { type: 'string' },
                    meaning: { type: 'string' }
                },
                required: ['loc', 'feat', 'meaning']
            }
        }
    },
    required: ['conclusion', 'evidences']
};

// ============================================================
// 路由处理
// ============================================================
app.post('/api/analyze/palm', apiLimiter, async (req, res, next) => {
    try {
        // 认证层：动态刷新凭证
        const authMode = await auth.refreshCredentials();
        if (authMode === 'offline') {
            return res.status(500).json({
                success: false,
                error: '【诊断】未检测到任何认证配置。请检查环境变量是否已设置。'
            });
        }

        const ai = auth.createAIClient(authMode);
        if (!ai) {
            return res.status(500).json({
                success: false,
                error: '【诊断】AI客户端创建失败'
            });
        }

        // 模型调用层：使用 responseSchema 确保结构化输出
        const { imageBase64, question } = req.body;
        if (!imageBase64) return res.status(400).json({ error: 'No image provided' });

        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const prompt = PALM_PROMPT.replace('{question}', question || '我的整体运势如何？');

        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                prompt,
                { inlineData: { data: base64Data, mimeType: 'image/jpeg' } }
            ],
            config: {
                temperature: 0.2,
                responseMimeType: 'application/json',
                responseSchema: PALM_SCHEMA
            }
        });

        const data = JSON.parse(response.text);
        res.json({ success: true, data: data });

    } catch (error) {
        next(error); // 传递给统一错误处理中间件
    }
});

app.post('/api/analyze/face', apiLimiter, async (req, res, next) => {
    try {
        // 认证层：动态刷新凭证
        const authMode = await auth.refreshCredentials();
        if (authMode === 'offline') {
            return res.status(500).json({
                success: false,
                error: '【诊断】未检测到任何认证配置。请检查环境变量是否已设置。'
            });
        }

        const ai = auth.createAIClient(authMode);
        if (!ai) {
            return res.status(500).json({
                success: false,
                error: '【诊断】AI客户端创建失败'
            });
        }

        // 模型调用层：使用 responseSchema 确保结构化输出
        const { imageBase64, question } = req.body;
        if (!imageBase64) return res.status(400).json({ error: 'No image provided' });

        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const prompt = FACE_PROMPT.replace('{question}', question || '我的健康与福泽如何？');

        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                prompt,
                { inlineData: { data: base64Data, mimeType: 'image/jpeg' } }
            ],
            config: {
                temperature: 0.2,
                responseMimeType: 'application/json',
                responseSchema: FACE_SCHEMA
            }
        });

        const data = JSON.parse(response.text);
        res.json({ success: true, data: data });

    } catch (error) {
        next(error); // 传递给统一错误处理中间件
    }
});

// ============================================================
// 统一错误处理中间件
// ============================================================
app.use((err, req, res, next) => {
    console.error('[Error]', err);
    res.status(500).json({
        success: false,
        error: err.message || '服务器内部错误'
    });
});

// Vercel Serverless Function 需要导出 app
module.exports = app;
