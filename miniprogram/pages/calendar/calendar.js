// pages/calendar/calendar.js
const api = require('../../utils/api.js');

Page({
  data: {
    currentYear: 2026,
    currentMonth: 8,
    todayStr: '',
    calendarDays: [], // 6*7=42个格子
    calendarData: {}, // 日期 -> { total_arrows, session_count }
    selectedDate: null, // 选中的日期 YYYY-MM-DD
    selectedDateSessions: [], // 选中日期的训练列表
    showDetail: false,
    weekDays: ['日', '一', '二', '三', '四', '五', '六'],
    monthNames: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  },

  onLoad() {
    const now = new Date();
    const today = this.formatDate(now);
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1,
      todayStr: today,
      selectedDate: today
    });
    this.generateCalendar();
    this.loadCalendarData();
  },

  onShow() {
    if (this.data.selectedDate) {
      this.loadSessionsForDate(this.data.selectedDate);
    }
  },

  formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  // 生成日历格子
  generateCalendar() {
    const { currentYear, currentMonth } = this.data;
    const firstDay = new Date(currentYear, currentMonth - 1, 1);
    const startWeekDay = firstDay.getDay(); // 0-6
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells = [];
    // 前面空的格子（上个月）
    for (let i = 0; i < startWeekDay; i++) {
      cells.push({ isEmpty: true });
    }
    // 本月
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateStr: dateStr,
        isToday: dateStr === this.data.todayStr
      });
    }
    // 后面补空（下个月）到42个
    while (cells.length < 42) {
      cells.push({ isEmpty: true });
    }

    this.setData({ calendarDays: cells });
  },

  // 加载当月数据
  async loadCalendarData() {
    try {
      const result = await api.getCalendar(this.data.currentYear, this.data.currentMonth);
      this.setData({ calendarData: result.data || {} });
    } catch (err) {
      console.error('加载日历数据失败', err);
    }
  },

  // 上一月
  onPrevMonth() {
    let { currentYear, currentMonth } = this.data;
    currentMonth--;
    if (currentMonth < 1) {
      currentMonth = 12;
      currentYear--;
    }
    this.setData({ currentYear, currentMonth });
    this.generateCalendar();
    this.loadCalendarData();
  },

  // 下一月
  onNextMonth() {
    let { currentYear, currentMonth } = this.data;
    currentMonth++;
    if (currentMonth > 12) {
      currentMonth = 1;
      currentYear++;
    }
    this.setData({ currentYear, currentMonth });
    this.generateCalendar();
    this.loadCalendarData();
  },

  // 点击某一天
  async onDayTap(e) {
    const dateStr = e.currentTarget.dataset.date;
    if (!dateStr) return;
    this.setData({ selectedDate: dateStr });
    this.loadSessionsForDate(dateStr);
  },

  async loadSessionsForDate(dateStr) {
    try {
      const sessions = await api.getSessionsByDate(dateStr);
      this.setData({
        selectedDateSessions: sessions || [],
        showDetail: true
      });
    } catch (err) {
      console.error('加载训练列表失败', err);
    }
  },

  // 点击会话查看详情
  onSessionTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/session-detail/session-detail?sessionId=${id}`
    });
  },

  // 返回今天
  onGoToday() {
    const now = new Date();
    const today = this.formatDate(now);
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1,
      selectedDate: today
    });
    this.generateCalendar();
    this.loadCalendarData();
    this.loadSessionsForDate(today);
  },

  // 关闭下方详情
  onCloseDetail() {
    this.setData({ showDetail: false, selectedDate: null });
  },

  stopPropagation() {}
});
