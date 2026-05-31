/**
 * 小小东 · 分享裂变模块
 * 功能：生成分享海报 / 管理邀请链接 / 追踪裂变数据
 */
const ShareManager = (() => {
  const STORAGE_KEY = 'xxd_share_data';
  const INVITE_PARAM = 'inv';

  // 分享文案库
  const SHARE_COPY = {
    palm: [
      "AI从我掌纹里读出了一个秘密... 你也来试试？ 🖐️",
      "掌纹里的命运密码，我刚看到了自己的 💰",
      "用中国玄学+AI科技解读掌纹，太有意思了！",
      "手相里的答案之书，每个人都不一样 🔮",
      "这个AI手相也太准了吧？！快来测测你的 ✨",
    ],
    face: [
      "AI面相分析：我的事业运居然是这样的... 🧿",
      "面相里的证据链，每一条都说到心坎里了",
      "从五官十二宫看命运，科学又有趣 🔬",
      "中国传统相法+现代AI，这个面相分析绝了！",
      "你的面相里藏着什么秘密？快来看看 👀",
    ],
  };

  /**
   * 生成唯一邀请码
   */
  function _generateInviteCode() {
    return 'xxd_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  /**
   * 获取当前用户的邀请码
   */
  function getInviteCode() {
    let data = _loadData();
    if (!data.inviteCode) {
      data.inviteCode = _generateInviteCode();
      _saveData(data);
    }
    return data.inviteCode;
  }

  /**
   * 生成分享链接
   * @param {'palm'|'face'} product
   */
  function getShareLink(product) {
    const code = getInviteCode();
    const base = window.location.origin + window.location.pathname;
    const productPath = product === 'palm' ? 'palm-reading/' : 'face-reading/';
    return `${base}${productPath}?${INVITE_PARAM}=${code}`;
  }

  /**
   * 检查当前页面是否来自邀请链接
   */
  function checkInviteSource() {
    const params = new URLSearchParams(window.location.search);
    return params.get(INVITE_PARAM);
  }

  /**
   * 记录邀请成功
   */
  function recordInvite(inviterCode) {
    if (!inviterCode) return;
    let data = _loadData();
    if (!data.invitedBy) {
      data.invitedBy = inviterCode;
      _saveData(data);
    }
  }

  /**
   * 获取随机分享文案
   * @param {'palm'|'face'} product
   */
  function getShareCopy(product) {
    const copies = SHARE_COPY[product] || SHARE_COPY.palm;
    return copies[Math.floor(Math.random() * copies.length)];
  }

  /**
   * 生成分享海报（Canvas）
   * @param {Object} options
   * @param {string} options.product - 'palm' | 'face'
   * @param {string} options.question - 用户提问
   * @param {string} options.conclusion - 核心结论
   * @returns {Promise<string>} base64 图片数据
   */
  async function generatePoster(options) {
    const { product, question, conclusion } = options;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // 海报尺寸 (3:4 竖版)
    canvas.width = 750;
    canvas.height = 1000;

    // 背景
    if (product === 'palm') {
      // 红黑白数据看板风格
      const grad = ctx.createLinearGradient(0, 0, 0, 1000);
      grad.addColorStop(0, '#0a0a0a');
      grad.addColorStop(0.5, '#1a1a1a');
      grad.addColorStop(1, '#0a0a0a');
      ctx.fillStyle = grad;
    } else {
      // 冷淡治愈风格
      const grad = ctx.createLinearGradient(0, 0, 0, 1000);
      grad.addColorStop(0, '#f0f4f8');
      grad.addColorStop(0.5, '#e8edf2');
      grad.addColorStop(1, '#f0f4f8');
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, 750, 1000);

    // 顶部装饰线
    ctx.fillStyle = product === 'palm' ? '#cc0000' : '#5b8fb9';
    ctx.fillRect(0, 0, 750, 4);

    // Logo / 品牌名
    ctx.fillStyle = product === 'palm' ? '#ffffff' : '#2d3748';
    ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(product === 'palm' ? '🖐️ 小小东 · 掌纹密码' : '🧿 小小东 · 面相洞察', 375, 80);

    // 分割线
    ctx.strokeStyle = product === 'palm' ? 'rgba(204,0,0,0.3)' : 'rgba(91,143,185,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(100, 110);
    ctx.lineTo(650, 110);
    ctx.stroke();

    // 用户问题
    ctx.fillStyle = product === 'palm' ? '#cc0000' : '#5b8fb9';
    ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`「${question || '我的命运如何？'}」`, 375, 200);

    // 核心结论
    ctx.fillStyle = product === 'palm' ? 'rgba(255,255,255,0.9)' : '#2d3748';
    ctx.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    const conclusionText = conclusion || 'AI已从你的面容中读取了命运线索...';
    _wrapText(ctx, conclusionText, 375, 300, 550, 34);

    // 神秘装饰图案
    ctx.fillStyle = product === 'palm' ? 'rgba(204,0,0,0.08)' : 'rgba(91,143,185,0.08)';
    ctx.font = '300px serif';
    ctx.fillText(product === 'palm' ? '☰' : '☯', 375, 650);

    // 底部CTA
    ctx.fillStyle = product === 'palm' ? '#cc0000' : '#5b8fb9';
    _roundRect(ctx, 175, 800, 400, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 扫码测测你的', 375, 835);

    // 底部小字
    ctx.fillStyle = product === 'palm' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)';
    ctx.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('仅供趣味参考 · 传统文化与AI科技的趣味融合', 375, 920);
    ctx.fillText('© 小小东工作室', 375, 950);

    return canvas.toDataURL('image/jpeg', 0.9);
  }

  /**
   * Canvas文字自动换行
   */
  function _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const chars = text.split('');
    let line = '';
    let currentY = y;

    for (let i = 0; i < chars.length; i++) {
      const testLine = line + chars[i];
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = chars[i];
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  }

  /**
   * Canvas绘制圆角矩形
   */
  function _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * 触发分享流程（生成海报 + 弹出分享面板）
   */
  async function triggerShare(options) {
    const posterData = await generatePoster(options);
    
    // 创建分享弹窗
    const overlay = document.createElement('div');
    overlay.id = 'xxd-share-overlay';
    overlay.innerHTML = `
      <div class="xxd-share-modal">
        <div class="xxd-share-header">
          <h3>📤 分享给好友解锁</h3>
          <button class="xxd-share-close" id="xxd-share-close">✕</button>
        </div>
        <div class="xxd-share-poster-wrap">
          <img src="${posterData}" alt="分享海报" class="xxd-share-poster-img"/>
        </div>
        <p class="xxd-share-tip">长按保存海报，分享到朋友圈或微信群</p>
        <p class="xxd-share-copy">${getShareCopy(options.product)}</p>
        <button class="xxd-share-done-btn" id="xxd-share-done">✅ 我已分享，领取奖励</button>
      </div>
    `;

    // 注入样式
    if (!document.getElementById('xxd-share-styles')) {
      const style = document.createElement('style');
      style.id = 'xxd-share-styles';
      style.textContent = `
        #xxd-share-overlay {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(0,0,0,0.85); z-index: 99998;
          display: flex; align-items: center; justify-content: center;
          animation: xxd-fade-in 0.3s ease;
        }
        .xxd-share-modal {
          background: #1e1e2e; border-radius: 20px; padding: 24px;
          width: 90%; max-width: 380px; text-align: center;
          max-height: 85vh; overflow-y: auto;
        }
        .xxd-share-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 16px;
        }
        .xxd-share-header h3 { color: #fff; margin: 0; font-size: 18px; }
        .xxd-share-close {
          background: none; border: none; color: rgba(255,255,255,0.5);
          font-size: 20px; cursor: pointer;
        }
        .xxd-share-poster-wrap {
          border-radius: 12px; overflow: hidden; margin-bottom: 16px;
        }
        .xxd-share-poster-img {
          width: 100%; display: block; border-radius: 12px;
        }
        .xxd-share-tip {
          color: rgba(255,255,255,0.6); font-size: 14px; margin: 8px 0;
        }
        .xxd-share-copy {
          color: rgba(255,255,255,0.8); font-size: 13px;
          background: rgba(255,255,255,0.05); padding: 10px 16px;
          border-radius: 8px; margin: 12px 0; line-height: 1.5;
        }
        .xxd-share-done-btn {
          width: 100%; padding: 14px; border: none; border-radius: 12px;
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff; font-size: 16px; font-weight: 600;
          cursor: pointer; margin-top: 8px; transition: all 0.3s;
        }
        .xxd-share-done-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 15px rgba(102,126,234,0.4);
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(overlay);

    return new Promise((resolve) => {
      document.getElementById('xxd-share-close').addEventListener('click', () => {
        overlay.remove();
        resolve(false);
      });
      document.getElementById('xxd-share-done').addEventListener('click', () => {
        overlay.remove();
        resolve(true); // 信任用户已分享
      });
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.remove();
          resolve(false);
        }
      });
    });
  }

  function _loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function _saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  return {
    getInviteCode,
    getShareLink,
    checkInviteSource,
    recordInvite,
    getShareCopy,
    generatePoster,
    triggerShare,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ShareManager;
}
