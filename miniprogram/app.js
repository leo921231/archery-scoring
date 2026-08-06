// app.js
App({
  onLaunch() {
    // 初始化全局配置
    // 注意：使用时请将 BASE_URL 替换为您群晖NAS映射后的外网地址
    // 例如花生壳提供的地址: 'https://your-domain.gnway.cc'
    this.globalData = {
      // 后端API地址，请根据实际部署情况修改
      BASE_URL: 'http://localhost:3000',
      // 记分规则：X +1, 10 +0, 9 -1, 8 -3, 7 -4, 6 -6, 5 -7, M 归0
      SCORE_RULES: {
        'X': 1,
        '10': 0,
        '9': -1,
        '8': -3,
        '7': -4,
        '6': -6,
        '5': -7,
        'M': null // 表示归0
      },
      // 箭数可选值
      ARROW_OPTIONS: [3, 5, 6, 9, 12]
    };
  },

  // 计算单个箭的分数差
  calcArrowScoreDelta(score) {
    const rules = this.globalData.SCORE_RULES;
    if (score === 'M' || rules[score] === null) return null;
    return rules[score];
  },

  // 计算一组箭的总分
  calcGroupScore(scores) {
    let hasM = false;
    let total = 0;
    scores.forEach(s => {
      const delta = this.calcArrowScoreDelta(s);
      if (delta === null) {
        hasM = true;
      } else {
        total += delta;
      }
    });
    if (hasM) return 0;
    return total;
  }
});
