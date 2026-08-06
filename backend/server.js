const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const { getDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// 确保 data 目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '射箭记分系统后端服务正常' });
});

// 创建训练会话
app.post('/api/sessions', async (req, res) => {
  const { arrows_per_group, target_score } = req.body;

  if (!arrows_per_group || !target_score) {
    return res.status(400).json({ error: '箭数和目标分数不能为空' });
  }

  const validArrowCounts = [3, 5, 6, 9, 12];
  if (!validArrowCounts.includes(arrows_per_group)) {
    return res.status(400).json({ error: '箭数必须是 3/5/6/9/12 之一' });
  }

  if (target_score < 1) {
    return res.status(400).json({ error: '目标分数最小为 1' });
  }

  const today = new Date().toISOString().split('T')[0];

  try {
    const db = await getDb();
    const result = db.prepareRun(
      'INSERT INTO training_sessions (date, arrows_per_group, target_score, total_score, total_arrows) VALUES (?, ?, ?, 0, 0)',
      [today, arrows_per_group, target_score]
    );
    res.json({ id: result.lastInsertRowid, date: today, arrows_per_group, target_score });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 添加一组箭的记录
app.post('/api/sessions/:id/groups', async (req, res) => {
  const sessionId = req.params.id;
  const { scores, group_score, group_index } = req.body;

  if (!scores || !Array.isArray(scores)) {
    return res.status(400).json({ error: '箭的分数记录格式错误' });
  }

  if (group_score === undefined || group_index === undefined) {
    return res.status(400).json({ error: '缺少必要参数' });
  }

  try {
    const db = await getDb();
    const session = db.prepareGet('SELECT * FROM training_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: '训练会话不存在' });
    }

    db.prepareRun(
      'INSERT INTO training_groups (session_id, group_index, scores, group_score) VALUES (?, ?, ?, ?)',
      [sessionId, group_index, JSON.stringify(scores), group_score]
    );

    // 更新会话的总分和总箭数
    db.prepareRun(
      'UPDATE training_sessions SET total_score = total_score + ?, total_arrows = total_arrows + ? WHERE id = ?',
      [group_score, scores.length, sessionId]
    );

    const updatedSession = db.prepareGet('SELECT * FROM training_sessions WHERE id = ?', [sessionId]);
    res.json({ success: true, session: updatedSession });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取训练会话详情（含所有箭组）
app.get('/api/sessions/:id', async (req, res) => {
  const sessionId = req.params.id;

  try {
    const db = await getDb();
    const session = db.prepareGet('SELECT * FROM training_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: '训练会话不存在' });
    }

    const groups = db.prepareAll(
      'SELECT * FROM training_groups WHERE session_id = ? ORDER BY group_index ASC',
      [sessionId]
    );

    session.groups = groups.map(g => ({
      ...g,
      scores: JSON.parse(g.scores)
    }));

    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 删除训练会话
app.delete('/api/sessions/:id', async (req, res) => {
  const sessionId = req.params.id;

  try {
    const db = await getDb();
    db.prepareRun('DELETE FROM training_groups WHERE session_id = ?', [sessionId]);
    db.prepareRun('DELETE FROM training_sessions WHERE id = ?', [sessionId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取日历数据（某年某月每天的箭数统计）
app.get('/api/calendar', async (req, res) => {
  const { year, month } = req.query;

  if (!year || !month) {
    return res.status(400).json({ error: '请提供 year 和 month 参数' });
  }

  // 格式化为 YYYY-MM
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;

  try {
    const db = await getDb();
    const rows = db.prepareAll(
      `SELECT date, SUM(total_arrows) as total_arrows, COUNT(*) as session_count
       FROM training_sessions
       WHERE date LIKE ?
       GROUP BY date
       ORDER BY date ASC`,
      [`${monthStr}%`]
    );

    const calendarMap = {};
    rows.forEach(row => {
      const day = parseInt(row.date.split('-')[2]);
      calendarMap[day] = {
        total_arrows: row.total_arrows,
        session_count: row.session_count
      };
    });

    res.json({ year: parseInt(year), month: parseInt(month), data: calendarMap });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取某天的所有训练会话
app.get('/api/sessions', async (req, res) => {
  const { date } = req.query;

  try {
    const db = await getDb();
    let sessions;
    if (date) {
      sessions = db.prepareAll(
        'SELECT * FROM training_sessions WHERE date = ? ORDER BY created_at DESC',
        [date]
      );
    } else {
      sessions = db.prepareAll(
        'SELECT * FROM training_sessions ORDER BY created_at DESC LIMIT 100'
      );
    }

    // 获取每个会话的箭组数量
    const sessionsWithGroupCount = sessions.map(s => {
      const groupCount = db.prepareGet(
        'SELECT COUNT(*) as cnt FROM training_groups WHERE session_id = ?',
        [s.id]
      );
      return { ...s, group_count: groupCount ? groupCount.cnt : 0 };
    });

    res.json(sessionsWithGroupCount);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 启动服务：先确保 DB 已初始化，再监听端口
getDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`射箭记分系统后端服务已启动: http://0.0.0.0:${PORT}`);
  });
}).catch(err => {
  console.error('数据库初始化失败:', err);
  process.exit(1);
});
