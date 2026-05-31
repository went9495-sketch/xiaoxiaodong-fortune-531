/**
 * 小小东 · 广告系统模块
 * 当前版本：模拟广告（倒计时弹窗）
 * 后续版本：接入穿山甲/优量汇等真实SDK
 * 
 * 平台适配策略：
 * - 微信小程序：使用 wx.createRewardedVideoAd (优量汇)
 * - 抖音小程序：使用穿山甲 SDK
 * - 纯 H5：使用模拟广告 → 后接第三方聚合
 */
const AdManager = (() => {
  // 广告配置
  const CONFIG = {
    rewardedVideo: {
      duration: 15,        // 激励视频时长（秒）
      skipAfter: null,     // 不允许跳过
    },
    interstitial: {
      duration: 5,         // 插屏广告时长（秒）
      skipAfter: 3,        // 3秒后可关闭
    },
    banner: {
      refreshInterval: 30, // Banner刷新间隔（秒）
    }
  };

  // 广告展示统计
  let stats = {
    rewardedShown: 0,
    rewardedCompleted: 0,
    interstitialShown: 0,
    bannerImpressions: 0,
  };

  /**
   * 创建模拟广告弹窗 DOM
   */
  function _createAdOverlay(type, duration, onComplete, onClose) {
    const overlay = document.createElement('div');
    overlay.id = 'xxd-ad-overlay';
    overlay.innerHTML = `
      <div class="xxd-ad-modal">
        <div class="xxd-ad-header">
          <span class="xxd-ad-badge">${type === 'rewarded' ? '🎬 激励视频广告' : '📢 广告'}</span>
          <span class="xxd-ad-timer" id="xxd-ad-timer">${duration}s</span>
        </div>
        <div class="xxd-ad-content">
          <div class="xxd-ad-placeholder">
            <div class="xxd-ad-icon">📺</div>
            <p class="xxd-ad-text">广告加载中...</p>
            <p class="xxd-ad-subtext">观看完毕即可解锁分析</p>
          </div>
          <div class="xxd-ad-progress">
            <div class="xxd-ad-progress-bar" id="xxd-ad-progress-bar"></div>
          </div>
        </div>
        <button class="xxd-ad-close-btn" id="xxd-ad-close-btn" disabled>
          观看中 (${duration}s)
        </button>
      </div>
    `;

    // 注入样式
    if (!document.getElementById('xxd-ad-styles')) {
      const style = document.createElement('style');
      style.id = 'xxd-ad-styles';
      style.textContent = `
        #xxd-ad-overlay {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(0,0,0,0.85); z-index: 99999;
          display: flex; align-items: center; justify-content: center;
          animation: xxd-fade-in 0.3s ease;
        }
        @keyframes xxd-fade-in { from { opacity: 0; } to { opacity: 1; } }
        .xxd-ad-modal {
          background: #1a1a2e; border-radius: 16px; padding: 24px;
          width: 90%; max-width: 360px; text-align: center;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        }
        .xxd-ad-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 20px;
        }
        .xxd-ad-badge {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff; padding: 4px 12px; border-radius: 20px;
          font-size: 12px; font-weight: 600;
        }
        .xxd-ad-timer {
          color: #ff6b6b; font-size: 18px; font-weight: 700;
          font-variant-numeric: tabular-nums;
        }
        .xxd-ad-content { margin: 20px 0; }
        .xxd-ad-placeholder {
          padding: 40px 20px;
          background: rgba(255,255,255,0.05);
          border-radius: 12px; margin-bottom: 16px;
        }
        .xxd-ad-icon { font-size: 48px; margin-bottom: 12px; }
        .xxd-ad-text { color: #fff; font-size: 16px; margin: 0 0 8px; }
        .xxd-ad-subtext { color: rgba(255,255,255,0.5); font-size: 13px; margin: 0; }
        .xxd-ad-progress {
          height: 4px; background: rgba(255,255,255,0.1);
          border-radius: 2px; overflow: hidden;
        }
        .xxd-ad-progress-bar {
          height: 100%; width: 0%;
          background: linear-gradient(90deg, #667eea, #764ba2);
          border-radius: 2px; transition: width 1s linear;
        }
        .xxd-ad-close-btn {
          margin-top: 20px; width: 100%; padding: 14px;
          border: none; border-radius: 12px;
          font-size: 15px; font-weight: 600; cursor: pointer;
          background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.4);
          transition: all 0.3s ease;
        }
        .xxd-ad-close-btn:not(:disabled) {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff; cursor: pointer;
        }
        .xxd-ad-close-btn:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 15px rgba(102,126,234,0.4);
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(overlay);

    // 开始倒计时
    let remaining = duration;
    const timer = document.getElementById('xxd-ad-timer');
    const progressBar = document.getElementById('xxd-ad-progress-bar');
    const closeBtn = document.getElementById('xxd-ad-close-btn');

    const interval = setInterval(() => {
      remaining--;
      if (timer) timer.textContent = `${remaining}s`;
      if (progressBar) {
        progressBar.style.width = `${((duration - remaining) / duration) * 100}%`;
      }
      if (closeBtn) {
        closeBtn.textContent = remaining > 0 ? `观看中 (${remaining}s)` : '✅ 领取奖励';
        closeBtn.disabled = remaining > 0;
      }
      if (remaining <= 0) {
        clearInterval(interval);
        if (type === 'rewarded') stats.rewardedCompleted++;
      }
    }, 1000);

    // 进度条初始动画
    requestAnimationFrame(() => {
      if (progressBar) progressBar.style.width = `${(1 / duration) * 100}%`;
    });

    closeBtn.addEventListener('click', () => {
      if (remaining <= 0) {
        overlay.remove();
        if (onComplete) onComplete(true);
      }
    });

    // 点击遮罩不关闭（激励视频必须看完）
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay && type !== 'rewarded') {
        overlay.remove();
        if (onClose) onClose();
      }
    });
  }

  /**
   * 显示激励视频广告
   * @returns {Promise<boolean>} 是否成功观看完毕
   */
  function showRewardedVideo() {
    stats.rewardedShown++;
    return new Promise((resolve) => {
      _createAdOverlay('rewarded', CONFIG.rewardedVideo.duration, (completed) => {
        resolve(completed);
      }, () => {
        resolve(false);
      });
    });
  }

  /**
   * 显示插屏广告
   */
  function showInterstitial() {
    stats.interstitialShown++;
    return new Promise((resolve) => {
      _createAdOverlay('interstitial', CONFIG.interstitial.duration, () => {
        resolve(true);
      }, () => {
        resolve(false);
      });
    });
  }

  /**
   * 获取广告统计
   */
  function getAdStats() {
    return { ...stats };
  }

  return {
    showRewardedVideo,
    showInterstitial,
    getAdStats,
    CONFIG,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AdManager;
}
