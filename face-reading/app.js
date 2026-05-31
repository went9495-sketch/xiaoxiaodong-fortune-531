/**
 * 面相洞察 - 核心逻辑
 */
document.addEventListener('DOMContentLoaded', () => {
    // 状态
    let state = {
        imageUploaded: false,
        question: '',
        questionType: 'health',
        quotaChecked: false
    };

    // DOM 元素
    const dom = {
        uploadArea: document.getElementById('upload-area'),
        imageInput: document.getElementById('image-input'),
        previewImage: document.getElementById('preview-image'),
        scanMesh: document.getElementById('scan-mesh'),
        uploadPlaceholder: document.getElementById('upload-placeholder'),
        qBtns: document.querySelectorAll('.xxd-q-btn'),
        btnAnalyze: document.getElementById('btn-analyze'),
        quotaTip: document.getElementById('quota-tip'),
        
        screens: {
            input: document.getElementById('screen-input'),
            loading: document.getElementById('screen-loading'),
            report: document.getElementById('screen-report'),
        }
    };

    // --- 初始化额度 ---
    function updateQuotaStatus() {
        const quota = QuotaManager.checkQuota('face');
        state.quotaChecked = true;
        
        if (quota.hasFree) {
            dom.quotaTip.innerHTML = `今日免费可用 <span class="highlight">${quota.remaining}</span> 次`;
        } else {
            dom.quotaTip.innerHTML = `免费次数已用完，<span class="highlight">可看广告或分享解锁</span>`;
        }
        checkAnalyzeReady();
    }
    updateQuotaStatus();

    // --- 交互逻辑 ---
    dom.uploadArea.addEventListener('click', () => dom.imageInput.click());
    dom.imageInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                dom.previewImage.src = e.target.result;
                dom.previewImage.style.display = 'block';
                dom.uploadPlaceholder.style.display = 'none';
                state.imageUploaded = true;
                checkAnalyzeReady();
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    });

    dom.qBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            dom.qBtns.forEach(b => b.classList.remove('selected'));
            e.target.classList.add('selected');
            state.question = e.target.textContent;
            state.questionType = e.target.getAttribute('data-type');
            checkAnalyzeReady();
        });
    });

    function checkAnalyzeReady() {
        if (state.imageUploaded && state.question && state.quotaChecked) {
            dom.btnAnalyze.disabled = false;
        } else {
            dom.btnAnalyze.disabled = true;
        }
    }

    // --- 分析流程 ---
    dom.btnAnalyze.addEventListener('click', async () => {
        const quota = QuotaManager.checkQuota('face');
        if (!quota.hasFree) {
            showUnlockModal();
            return;
        }
        startAnalysis();
    });

    function showUnlockModal() {
        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="xxd-modal-overlay">
                <div class="xxd-modal" style="background:#fff; border:1px solid #e2e8f0; color:#1e293b;">
                    <h3 style="color:#1e293b;">次数已用完</h3>
                    <p style="color:#64748b;">今天的面相免费解析次数已用完啦，请选择解锁方式继续体验：</p>
                    <div class="xxd-modal-actions">
                        <button class="xxd-main-btn xxd-btn-blue" id="btn-unlock-share" style="margin-bottom:12px; box-shadow:none;">📤 分享给好友解锁</button>
                        <button class="xxd-outline-btn" id="btn-unlock-ad" style="margin-top:0;">📺 观看广告解锁 (15s)</button>
                    </div>
                    <button class="xxd-close-modal" id="btn-close-modal" style="color:#94a3b8; border:none; background:none; cursor:pointer; margin-top:16px;">取消</button>
                </div>
            </div>
            <style>
                .xxd-modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 999; display: flex; align-items: center; justify-content: center; }
                .xxd-modal { padding: 24px; border-radius: 16px; width: 90%; max-width: 320px; text-align: center; }
            </style>
        `;

        document.getElementById('btn-close-modal').onclick = () => container.innerHTML = '';
        
        document.getElementById('btn-unlock-ad').onclick = async () => {
            container.innerHTML = '';
            const completed = await AdManager.showRewardedVideo();
            if (completed) {
                QuotaManager.addExtraQuota('face', 'ad');
                startAnalysis();
            }
        };

        document.getElementById('btn-unlock-share').onclick = async () => {
            container.innerHTML = '';
            const completed = await ShareManager.triggerShare({
                product: 'face',
                question: state.question,
                conclusion: '基于中医望诊与传统相法，我获得了面相诊断...'
            });
            if (completed) {
                QuotaManager.addExtraQuota('face', 'share');
                startAnalysis();
            }
        };
    }

    async function startAnalysis() {
        QuotaManager.useQuota('face');
        updateQuotaStatus();

        dom.screens.input.classList.remove('active');
        dom.screens.loading.classList.add('active');

        const loadingTexts = [
            "锁定面部轮廓及五官比例...",
            "提取山根、印堂、地阁区域特征...",
            "建立面部视觉证据链...",
            "融合中医面诊体系生成报告..."
        ];

        const pText = document.getElementById('loading-text');

        // 同时启动：API请求 + 加载动画
        const apiPromise = generateReportData();

        // 加载动画（独立进行）
        for(let i=0; i<4; i++) {
            pText.textContent = loadingTexts[i];
            await new Promise(r => setTimeout(r, 800));
        }

        // 等待API完成（如果还没完成）
        pText.textContent = "正在生成专属报告...";
        await apiPromise;

        dom.screens.loading.classList.remove('active');
        dom.screens.report.classList.add('active');
    }

    // --- 数据生成逻辑 (真实请求AI后端) ---
    async function generateReportData() {
        document.getElementById('r-question').textContent = state.question;
        
        try {
            const imageBase64 = dom.previewImage.src;

            const response = await fetch('/api/analyze/face', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageBase64, question: state.question })
            });

            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error || '分析失败');
            }

            const aiData = result.data;

            // 渲染结论
            document.getElementById('r-conclusion').textContent = aiData.conclusion;

            // 渲染证据链
            const evHtml = aiData.evidences.map(e => `
                <div class="xxd-evidence-card">
                    <div class="xxd-e-row"><div class="xxd-e-label">宫位：</div><div class="xxd-e-value">${e.loc}</div></div>
                    <div class="xxd-e-row"><div class="xxd-e-label">特征：</div><div class="xxd-e-value">${e.feat}</div></div>
                    <div class="xxd-e-meaning"><strong>相法解读：</strong>${e.meaning}</div>
                </div>
            `).join('');
            document.getElementById('r-evidences').innerHTML = evHtml;

            state.currentConclusion = aiData.conclusion;

        } catch (error) {
            console.error('API请求错误:', error);
            document.getElementById('r-conclusion').textContent = "网络请求失败，请确保本地服务器(端口3000)已启动。错误信息: " + error.message;
            document.getElementById('r-evidences').innerHTML = "";
        }
    }

    // --- 报告页操作 ---
    document.getElementById('btn-save-share').addEventListener('click', async () => {
        await ShareManager.triggerShare({
            product: 'face',
            question: state.question,
            conclusion: state.currentConclusion
        });
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        dom.screens.report.classList.remove('active');
        dom.screens.input.classList.add('active');
        updateQuotaStatus();
    });
});
