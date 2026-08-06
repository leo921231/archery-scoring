// API 封装工具
const app = getApp();

function request(url, method = 'GET', data = {}) {
  return new Promise((resolve, reject) => {
    const BASE_URL = app.globalData.BASE_URL;
    wx.request({
      url: BASE_URL + url,
      method: method,
      data: data,
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(res.data || { error: '请求失败' });
        }
      },
      fail: (err) => {
        reject({ error: err.errMsg || '网络错误' });
      }
    });
  });
}

module.exports = {
  // 健康检查
  health: () => request('/api/health'),

  // 创建训练会话
  createSession: (arrowsPerGroup, targetScore) =>
    request('/api/sessions', 'POST', {
      arrows_per_group: arrowsPerGroup,
      target_score: targetScore
    }),

  // 添加箭组
  addGroup: (sessionId, scores, groupScore, groupIndex) =>
    request(`/api/sessions/${sessionId}/groups`, 'POST', {
      scores: scores,
      group_score: groupScore,
      group_index: groupIndex
    }),

  // 获取会话详情
  getSession: (sessionId) => request(`/api/sessions/${sessionId}`),

  // 删除会话
  deleteSession: (sessionId) => request(`/api/sessions/${sessionId}`, 'DELETE'),

  // 获取日历数据
  getCalendar: (year, month) =>
    request(`/api/calendar?year=${year}&month=${month}`),

  // 获取某天的训练列表
  getSessionsByDate: (date) =>
    request(`/api/sessions?date=${date}`),

  // 获取全部训练列表
  getAllSessions: () => request('/api/sessions')
};
