/**
 * 小小东 · 每日免费次数管理模块
 * 手相和面相各独立计数，每天免费1次
 * 超出后通过 观看广告 或 分享邀请 解锁
 */
const QuotaManager = (() => {
  const STORAGE_KEY = 'xxd_fortune_quota';
  const FREE_LIMIT = 1; // 每天每个产品免费次数

  function _getToday() {
    return new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  }

  function _loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function _saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function _ensureToday() {
    const today = _getToday();
    let data = _loadData();
    if (!data || data.date !== today) {
      data = {
        date: today,
        palmUsed: 0,      // 手相今日已用次数
        faceUsed: 0,      // 面相今日已用次数
        palmExtra: 0,     // 手相广告/分享解锁的额外次数
        faceExtra: 0,     // 面相广告/分享解锁的额外次数
        totalPalm: 0,     // 手相历史总使用次数
        totalFace: 0,     // 面相历史总使用次数
        inviteCount: 0,   // 今日邀请成功数
      };
    }
    return data;
  }

  /**
   * 检查某个产品今天是否有可用次数
   * @param {'palm'|'face'} product
   * @returns {{ hasFree: boolean, remaining: number, usedToday: number }}
   */
  function checkQuota(product) {
    const data = _ensureToday();
    const used = product === 'palm' ? data.palmUsed : data.faceUsed;
    const extra = product === 'palm' ? data.palmExtra : data.faceExtra;
    const totalAvailable = FREE_LIMIT + extra;
    const remaining = Math.max(0, totalAvailable - used);
    return {
      hasFree: remaining > 0,
      remaining,
      usedToday: used,
      isFreeUse: used < FREE_LIMIT, // 本次是免费还是解锁的
    };
  }

  /**
   * 消耗一次使用次数
   * @param {'palm'|'face'} product
   * @returns {boolean} 是否成功
   */
  function useQuota(product) {
    const data = _ensureToday();
    const quota = checkQuota(product);
    if (!quota.hasFree) return false;

    if (product === 'palm') {
      data.palmUsed++;
      data.totalPalm++;
    } else {
      data.faceUsed++;
      data.totalFace++;
    }
    _saveData(data);
    return true;
  }

  /**
   * 通过广告或分享获得额外次数
   * @param {'palm'|'face'} product
   * @param {'ad'|'share'} method
   */
  function addExtraQuota(product, method) {
    const data = _ensureToday();
    if (product === 'palm') {
      data.palmExtra++;
    } else {
      data.faceExtra++;
    }
    if (method === 'share') {
      data.inviteCount++;
    }
    _saveData(data);
  }

  /**
   * 获取用户统计数据
   */
  function getStats() {
    const data = _ensureToday();
    return {
      todayPalmUsed: data.palmUsed,
      todayFaceUsed: data.faceUsed,
      totalPalm: data.totalPalm,
      totalFace: data.totalFace,
      todayInvites: data.inviteCount,
    };
  }

  return {
    checkQuota,
    useQuota,
    addExtraQuota,
    getStats,
    FREE_LIMIT,
  };
})();

// 导出（兼容 ES Module 和 Script 标签引入）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = QuotaManager;
}
