// pages/index/index.js
const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    arrowOptions: [],
    arrowIndex: 2, // 默认6箭
    arrowsPerGroup: 6,
    targetScore: 15,
    showInputModal: false,
    inputScore: '15'
  },

  onLoad() {
    const options = app.globalData.ARROW_OPTIONS;
    this.setData({
      arrowOptions: options,
      arrowsPerGroup: options[this.data.arrowIndex]
    });
  },

  // 箭数减
  onArrowMinus() {
    if (this.data.arrowIndex > 0) {
      const newIndex = this.data.arrowIndex - 1;
      this.setData({
        arrowIndex: newIndex,
        arrowsPerGroup: this.data.arrowOptions[newIndex]
      });
    }
  },

  // 箭数加
  onArrowPlus() {
    if (this.data.arrowIndex < this.data.arrowOptions.length - 1) {
      const newIndex = this.data.arrowIndex + 1;
      this.setData({
        arrowIndex: newIndex,
        arrowsPerGroup: this.data.arrowOptions[newIndex]
      });
    }
  },

  // 目标分数减
  onScoreMinus() {
    if (this.data.targetScore > 1) {
      const newScore = this.data.targetScore - 1;
      this.setData({
        targetScore: newScore,
        inputScore: String(newScore)
      });
    }
  },

  // 目标分数加
  onScorePlus() {
    const newScore = this.data.targetScore + 1;
    this.setData({
      targetScore: newScore,
      inputScore: String(newScore)
    });
  },

  // 点击分数，弹出输入框
  onScoreTap() {
    this.setData({
      inputScore: String(this.data.targetScore),
      showInputModal: true
    });
  },

  onInputChange(e) {
    this.setData({
      inputScore: e.detail.value
    });
  },

  onInputConfirm() {
    let val = parseInt(this.data.inputScore);
    if (isNaN(val) || val < 1) {
      val = 1;
    }
    this.setData({
      targetScore: val,
      inputScore: String(val),
      showInputModal: false
    });
  },

  onInputCancel() {
    this.setData({
      showInputModal: false
    });
  },

  // 开始训练
  async onStart() {
    wx.showLoading({ title: '加载中...' });
    try {
      const result = await api.createSession(this.data.arrowsPerGroup, this.data.targetScore);
      wx.hideLoading();
      // 跳转到训练页面
      wx.navigateTo({
        url: `/pages/training/training?sessionId=${result.id}&arrows=${result.arrows_per_group}&target=${result.target_score}`
      });
    } catch (err) {
      wx.hideLoading();
      wx.showToast({
        title: err.error || '创建失败',
        icon: 'none'
      });
    }
  }
});
