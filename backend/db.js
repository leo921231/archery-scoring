const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'archery.db');

let dbPromise = null;

async function getDb() {
  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    const SQL = await initSqlJs();

    let db;
    // 如果数据库文件存在，从文件读取
    if (fs.existsSync(dbPath)) {
      const fileBuffer = fs.readFileSync(dbPath);
      db = new SQL.Database(fileBuffer);
    } else {
      // 确保目录存在
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      db = new SQL.Database();
    }

    // 初始化表结构
    db.run(`
      CREATE TABLE IF NOT EXISTS training_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        arrows_per_group INTEGER NOT NULL,
        target_score INTEGER NOT NULL,
        total_score INTEGER DEFAULT 0,
        total_arrows INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );
    `);
    db.run(`
      CREATE TABLE IF NOT EXISTS training_groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        group_index INTEGER NOT NULL,
        scores TEXT NOT NULL,
        group_score INTEGER NOT NULL,
        FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
      );
    `);
    db.run(`CREATE INDEX IF NOT EXISTS idx_sessions_date ON training_sessions(date)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_groups_session ON training_groups(session_id)`);

    // 保存到磁盘的函数
    db.save = () => {
      const data = db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(dbPath, buffer);
    };

    // 封装 prepare 风格的方法
    db.prepareRun = function(sql, params = []) {
      const stmt = this.prepare(sql);
      stmt.run(params);
      stmt.free();
      // 注意：必须在保存前取 lastInsertRowid，保存会重置这个值
      const idStmt = this.prepare('SELECT last_insert_rowid() AS id, changes() AS ch');
      idStmt.step();
      const res = idStmt.getAsObject();
      idStmt.free();
      this.save();
      return {
        lastInsertRowid: res.id,
        changes: res.ch
      };
    };

    db.prepareGet = function(sql, params = []) {
      const stmt = this.prepare(sql);
      stmt.bind(params);
      let row = null;
      if (stmt.step()) {
        row = stmt.getAsObject();
      }
      stmt.free();
      return row;
    };

    db.prepareAll = function(sql, params = []) {
      const stmt = this.prepare(sql);
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return rows;
    };

    // 定期自动保存（每 10 秒）
    setInterval(() => {
      try { db.save(); } catch(e) {}
    }, 10000);

    // 进程退出前保存
    process.on('exit', () => { try { db.save(); } catch(e) {} });

    return db;
  })();

  return dbPromise;
}

module.exports = { getDb };
