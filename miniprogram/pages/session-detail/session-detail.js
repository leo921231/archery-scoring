// pages/session-detail/session-detail.js
const api = require('../../utils/api.js');
const app = getApp();

Page({
  data: {
    sessionId: null,
    session: null,
    groups: [],
    loading: true
  },

  onLoad(options) {
    const id = options.sessionId;
    this.setData({ sessionId: id });
    this.loadDetail();
  },

  async loadDetail() {
    wx.showLoading({ title: '加载中...' });
    try {
      const session = await api.getSession(this.data.sessionId);
      this.setData({
        session: session,
        groups: session.groups || [],
        loading: false
      });
      wx.hideLoading();
      wx.setNavigationBarTitle({ title: `${session.date} 训练详情` });
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: err.error || '加载失败', icon: 'none' });
    }
  },

  onDelete() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这次训练记录吗？此操作无法撤销。',
      confirmColor: '#e74c3c',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });
          try {
            await api.deleteSession(this.data.sessionId);
            wx.hideLoading();
            wx.showToast({ title: '已删除', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 600);
          } catch (err) {
            wx.hideLoading();
            wx.showToast({ title: err.error || '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 获取分数徽章颜色类
  getScoreClass(score) {
    return 'score-' + score;
  }
});
