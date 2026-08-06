// pages/training/training.js
const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    sessionId: null,
    arrowsPerGroup: 6,
    targetScore: 15,
    currentScore: 0,
    currentGroupIndex: 1, // 第N组
    // 当前组的箭分数数组，例如 ['X', '9', '8', ...]
    currentArrows: [],
    // 当前选中的箭序号（用于弹出输入板），-1表示未选中
    selectedArrowIndex: -1,
    // 显示输入板
    showScorePad: false,
    // 输入板可选分数
    scoreOptions: ['X', '10', '9', '8', '7', '6', '5', 'M'],
    // 已提交的箭组历史
    completedGroups: [],
    // 总箭数
    totalArrowsShot: 0,
    // 显示退出确认
    showConfirm: false
  },

  onLoad(options) {
    const sessionId = options.sessionId;
    const arrows = parseInt(options.arrows) || 6;
    const target = parseInt(options.target) || 15;

    const currentArrows = new Array(arrows).fill(null);

    this.setData({
      sessionId: sessionId,
      arrowsPerGroup: arrows,
      targetScore: target,
      currentArrows: currentArrows
    });

    wx.setNavigationBarTitle({ title: `训练中 - 每组${arrows}箭` });
  },

  // 点击箭方块
  onArrowTap(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({
      selectedArrowIndex: index,
      showScorePad: true
    });
  },

  // 选择分数
  onScoreSelect(e) {
    const score = e.currentTarget.dataset.score;
    const index = this.data.selectedArrowIndex;
    if (index < 0) return;

    const newArrows = [...this.data.currentArrows];
    newArrows[index] = score;

    this.setData({
      currentArrows: newArrows,
      showScorePad: false,
      selectedArrowIndex: -1
    });

    // 检查是否全部填完，如果填完且没有空值，自动提交
    const allFilled = newArrows.every(s => s !== null);
    if (allFilled) {
      // 延迟一下让用户看到结果
      setTimeout(() => this.submitCurrentGroup(), 400);
    } else {
      // 否则跳到下一个空位置
      const nextEmpty = newArrows.findIndex(s => s === null);
      if (nextEmpty >= 0) {
        setTimeout(() => {
          this.setData({
            selectedArrowIndex: nextEmpty,
            showScorePad: true
          });
        }, 100);
      }
    }
  },

  // 删除当前选中的分数
  onDeleteScore() {
    const index = this.data.selectedArrowIndex;
    if (index < 0) return;

    const newArrows = [...this.data.currentArrows];
    newArrows[index] = null;

    this.setData({
      currentArrows: newArrows,
      showScorePad: false,
      selectedArrowIndex: -1
    });
  },

  // 关闭输入板
  onClosePad() {
    this.setData({
      showScorePad: false,
      selectedArrowIndex: -1
    });
  },

  // 提交当前组
  async submitCurrentGroup() {
    const { currentArrows, sessionId, currentGroupIndex, arrowsPerGroup } = this.data;

    // 检查是否有未填的
    const hasEmpty = currentArrows.some(s => s === null);
    if (hasEmpty) {
      wx.showToast({ title: '请填写每一支箭的分数', icon: 'none' });
      return;
    }

    const groupScore = app.calcGroupScore(currentArrows);
    wx.showLoading({ title: '提交中...' });

    try {
      const result = await api.addGroup(
        sessionId,
        currentArrows,
        groupScore,
        currentGroupIndex
      );
      wx.hideLoading();

      const newCompletedGroups = [...this.data.completedGroups, {
        group_index: currentGroupIndex,
        scores: [...currentArrows],
        group_score: groupScore
      }];

      const resetArrows = new Array(arrowsPerGroup).fill(null);

      this.setData({
        completedGroups: newCompletedGroups,
        currentScore: result.session.total_score,
        totalArrowsShot: result.session.total_arrows,
        currentGroupIndex: currentGroupIndex + 1,
        currentArrows: resetArrows
      });

      wx.showToast({ title: '已记录，继续加油！', icon: 'success' });

    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: err.error || '提交失败', icon: 'none' });
    }
  },

  // 手动提交
  onSubmitGroup() {
    this.submitCurrentGroup();
  },

  // 清空当前组
  onClearGroup() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空当前组未提交的所有数据吗？',
      success: (res) => {
        if (res.confirm) {
          const resetArrows = new Array(this.data.arrowsPerGroup).fill(null);
          this.setData({ currentArrows: resetArrows });
        }
      }
    });
  },

  // 结束训练
  onEndTraining() {
    this.setData({ showConfirm: true });
  },

  onCancelEnd() {
    this.setData({ showConfirm: false });
  },

  onConfirmEnd() {
    const { completedGroups, currentScore, targetScore, totalArrowsShot } = this.data;
    const groupCount = completedGroups.length;
    const diff = currentScore - targetScore;

    let summary = `训练完成！\n\n共完成 ${groupCount} 组，${totalArrowsShot} 支箭\n累计得分：${currentScore} 分\n目标分数：${targetScore} 分\n`;
    if (diff >= 0) {
      summary += `超出目标：+${diff} 分，太棒了！🎯`;
    } else {
      summary += `距离目标还差：${diff} 分，继续加油！💪`;
    }

    wx.showModal({
      title: '训练总结',
      content: summary,
      showCancel: false,
      confirmText: '好的',
      success: () => {
        wx.navigateBack();
      }
    });
  },

  // 阻止冒泡
  stopPropagation() {}
});
