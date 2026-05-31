/**
 * 掌纹密码 - 核心逻辑
 */
document.addEventListener('DOMContentLoaded', () => {
    // 状态
    let state = {
        imageUploaded: false,
        question: '',
        questionType: 'career', // career, wealth, love, fortune
        quotaChecked: false
    };

    // DOM 元素
    const dom = {
        uploadArea: document.getElementById('upload-area'),
        imageInput: document.getElementById('image-input'),
        previewImage: document.getElementById('preview-image'),
        scanLine: document.getElementById('scan-line'),
        uploadPlaceholder: document.getElementById('upload-placeholder'),
        qBtns: document.querySelectorAll('.xxd-q-btn'),
        customQuestion: document.getElementById('custom-question'),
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
        const quota = QuotaManager.checkQuota('palm');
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
    // 上传图片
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

    // 选择问题
    dom.qBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            dom.qBtns.forEach(b => b.classList.remove('selected'));
            e.target.classList.add('selected');
            dom.customQuestion.value = '';
            state.question = e.target.textContent;
            
            // 简单判定类型
            if (state.question.includes('副业') || state.question.includes('事业') || state.question.includes('创业')) state.questionType = 'career';
            else if (state.question.includes('财')) state.questionType = 'wealth';
            else if (state.question.includes('姻缘') || state.question.includes('感情')) state.questionType = 'love';
            else state.questionType = 'fortune';
            
            checkAnalyzeReady();
        });
    });

    dom.customQuestion.addEventListener('input', (e) => {
        if (e.target.value.trim()) {
            dom.qBtns.forEach(b => b.classList.remove('selected'));
            state.question = e.target.value;
            state.questionType = 'fortune'; // 自定义默认走通用运势
            checkAnalyzeReady();
        } else {
            state.question = '';
            checkAnalyzeReady();
        }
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
        const quota = QuotaManager.checkQuota('palm');
        
        if (!quota.hasFree) {
            // 弹出解锁选择
            showUnlockModal();
            return;
        }

        startAnalysis();
    });

    function showUnlockModal() {
        const modalId = 'unlock-modal';
        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="xxd-modal-overlay" id="${modalId}">
                <div class="xxd-modal">
                    <h3>次数已用完</h3>
                    <p>今天的手相免费解析次数已用完啦，请选择解锁方式继续体验：</p>
                    <div class="xxd-modal-actions">
                        <button class="xxd-main-btn" id="btn-unlock-share" style="margin-bottom:12px;">📤 分享给好友解锁</button>
                        <button class="xxd-outline-btn" id="btn-unlock-ad" style="margin-top:0;">📺 观看广告解锁 (15s)</button>
                    </div>
                    <button class="xxd-close-modal" id="btn-close-modal">取消</button>
                </div>
            </div>
            <style>
                .xxd-modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 999; display: flex; align-items: center; justify-content: center; }
                .xxd-modal { background: #1a1a2e; border: 1px solid #27272a; padding: 24px; border-radius: 16px; width: 90%; max-width: 320px; text-align: center; }
                .xxd-modal h3 { margin-bottom: 12px; }
                .xxd-modal p { font-size: 14px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.5; }
                .xxd-close-modal { margin-top: 16px; background: none; border: none; color: #a1a1aa; font-size: 14px; text-decoration: underline; cursor: pointer; }
            </style>
        `;

        document.getElementById('btn-close-modal').onclick = () => container.innerHTML = '';
        
        document.getElementById('btn-unlock-ad').onclick = async () => {
            container.innerHTML = '';
            const completed = await AdManager.showRewardedVideo();
            if (completed) {
                QuotaManager.addExtraQuota('palm', 'ad');
                startAnalysis();
            }
        };

        document.getElementById('btn-unlock-share').onclick = async () => {
            container.innerHTML = '';
            // 触发分享流程 (假定用户为了测问题分享)
            const completed = await ShareManager.triggerShare({
                product: 'palm',
                question: state.question,
                conclusion: '神秘力量正在解读我的掌纹...'
            });
            if (completed) {
                QuotaManager.addExtraQuota('palm', 'share');
                startAnalysis();
            }
        };
    }

    async function startAnalysis() {
        // 扣除次数
        QuotaManager.useQuota('palm');
        updateQuotaStatus();

        // 切换屏幕
        dom.screens.input.classList.remove('active');
        dom.screens.loading.classList.add('active');

        // 加载动画文案
        const loadingTexts = [
            "正在扫描掌丘高低分布...",
            "正在提取生命线与智慧线交角...",
            "对比《麻衣神相》理纹数据库...",
            "结合问题提取关键证据链..."
        ];

        const pBar = document.getElementById('progress-bar');
        const pText = document.getElementById('loading-text');

        // 同时启动：API请求 + 加载动画
        const apiPromise = generateReportData();

        // 加载动画（独立进行）
        let progress = 0;
        for(let i=0; i<4; i++) {
            pText.textContent = loadingTexts[i];
            await new Promise(r => setTimeout(r, 800));
            progress += 25;
            pBar.style.width = progress + '%';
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
            // 获取Base64图片数据
            const imageBase64 = dom.previewImage.src;

            const response = await fetch('/api/analyze/palm', {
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
            document.getElementById('r-conclusion').innerHTML = aiData.conclusion;
            document.getElementById('r-reason').textContent = aiData.reason;

            // 渲染证据链
            const evHtml = aiData.evidences.map((e, i) => `
                <div class="xxd-evidence-card">
                    <div class="xxd-e-header">
                        <span>EVIDENCE 0${i+1}</span>
                        <span class="xxd-e-location">🎯 ${e.loc}</span>
                    </div>
                    <div class="xxd-e-feature">${e.feat}</div>
                    <div class="xxd-e-meaning">${e.m}</div>
                </div>
            `).join('');
            document.getElementById('r-evidences').innerHTML = evHtml;

            // 渲染建议
            const advHtml = aiData.advice.map(a => `<li>${a}</li>`).join('');
            document.getElementById('r-advice').innerHTML = advHtml;

            // 保存当前报告结论用于分享
            state.currentConclusion = aiData.conclusion.replace(/<[^>]+>/g, '');

        } catch (error) {
            console.error('API请求错误:', error);
            document.getElementById('r-conclusion').innerHTML = "网络请求失败，请确保本地服务器(端口3000)已启动并开启了全局代理。";
            document.getElementById('r-reason').textContent = error.message;
            document.getElementById('r-evidences').innerHTML = "";
            document.getElementById('r-advice').innerHTML = "";
        }
    }

    // --- 报告页操作 ---
    document.getElementById('btn-save-share').addEventListener('click', async () => {
        await ShareManager.triggerShare({
            product: 'palm',
            question: state.question,
            conclusion: state.currentConclusion
        });
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        dom.screens.report.classList.remove('active');
        dom.screens.input.classList.add('active');
        dom.customQuestion.value = '';
        state.question = '';
        updateQuotaStatus();
    });
});
