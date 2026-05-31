require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

if (process.env.HTTPS_PROXY) {
    console.log(`[Proxy] Using proxy: ${process.env.HTTPS_PROXY}`);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const projectId = process.env.GCP_PROJECT_ID || 'project-e3177fe6-42e6-4e28-9e1';
const location = 'global'; // 根据最新文档，新模型通常部署在 global 区域

// 使用 2026 年最新的统一 SDK
const ai = new GoogleGenAI({
    vertexai: true,
    project: projectId,
    location: location
});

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

app.post('/api/analyze/palm', async (req, res) => {
    try {
        const { imageBase64, question } = req.body;
        if (!imageBase64) return res.status(400).json({ error: 'No image provided' });

        console.log(`[API] 收到手相分析请求，问题: ${question}`);
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const prompt = PALM_PROMPT.replace('{question}', question || '我的整体运势如何？');

        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                prompt,
                { inlineData: { data: base64Data, mimeType: 'image/jpeg' } }
            ],
            config: { temperature: 0.2 }
        });

        let text = response.text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const data = JSON.parse(text);

        res.json({ success: true, data: data });

    } catch (error) {
        console.error('[Error] 分析失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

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

app.post('/api/analyze/face', async (req, res) => {
    try {
        const { imageBase64, question } = req.body;
        if (!imageBase64) return res.status(400).json({ error: 'No image provided' });

        console.log(`[API] 收到面相分析请求，问题: ${question}`);
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const prompt = FACE_PROMPT.replace('{question}', question || '我的健康与福泽如何？');

        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                prompt,
                { inlineData: { data: base64Data, mimeType: 'image/jpeg' } }
            ],
            config: { temperature: 0.2 }
        });

        let text = response.text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const data = JSON.parse(text);

        res.json({ success: true, data: data });

    } catch (error) {
        console.error('[Error] 面相分析失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`✅ Server is running on http://localhost:${PORT}`);
    console.log(`🤖 Using Google GenAI SDK with Project: ${projectId} | Model: Gemini 3.1 Flash-Lite`);
});
