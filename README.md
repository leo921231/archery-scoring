# 🏹 射箭记分系统 (Archery Scoring)

一个用于记录射箭训练分数的微信小程序 + 后端服务。支持按组记录箭数、自定义目标分数、历史数据日历看板查看。

---

## 📁 项目结构

```
.
├── backend/                 # 后端服务 (Node.js + Express + SQLite)
│   ├── Dockerfile          # Docker 镜像构建文件
│   ├── package.json        # 依赖配置
│   ├── server.js           # 主服务入口 & API 路由
│   ├── db.js               # 数据库初始化
│   └── data/               # 数据库文件目录 (挂载卷)
├── miniprogram/             # 微信小程序前端代码
│   ├── app.js/json/wxss   # 小程序全局配置
│   ├── project.config.json # 开发者工具项目配置
│   ├── sitemap.json
│   ├── utils/
│   │   └── api.js          # API 请求封装
│   └── pages/
│       ├── index/           # 首页：箭数/目标分设置 & 开始训练
│       ├── training/        # 训练记录页：记分输入板
│       ├── calendar/        # 数据看板：日历 + 当日训练列表
│       └── session-detail/  # 训练详情页：每组箭明细
├── docker-compose.yml       # 一键启动 (推荐群晖使用)
└── DEPLOY.md               # 群晖 NAS + 花生壳 部署指南
```

---

## 🎯 功能说明

### 记分规则
| 分数 | X (黄心) | 10 | 9 | 8 | 7 | 6 | 5 | M (脱靶) |
|------|----------|----|---|---|---|---|---|----------|
| 分值 | **+1**   | +0 | -1 | -3 | -4 | -6 | -7 | **本组归 0** |

### 小程序功能
- ✅ 每组箭数可选：3 / 5 / 6 / 9 / 12（加减按钮切换）
- ✅ 目标分数自定义：默认 15，支持加减或直接点击输入
- ✅ 开始训练后实时显示：目标分 / 当前分 / 已射箭数
- ✅ 箭方块 + 底部输入板（X,10,9,8,7,6,5,M + 删除按钮）
- ✅ 一组填完自动提交并切换到下一组
- ✅ 结束训练时显示训练总结
- ✅ 日历看板：标记有训练的日期，显示射箭总数
- ✅ 点击日期查看当日所有训练，点击训练查看每组箭详情
- ✅ 支持删除训练记录

### 后端 API
- `GET  /api/health` - 健康检查
- `POST /api/sessions` - 创建训练会话
- `POST /api/sessions/:id/groups` - 添加箭组
- `GET  /api/sessions/:id` - 获取会话详情（含箭组）
- `DELETE /api/sessions/:id` - 删除会话
- `GET  /api/calendar?year=&month=` - 某月日历数据
- `GET  /api/sessions?date=YYYY-MM-DD` - 某天训练列表

---

## 🚀 快速开始（本地开发）

### 1. 启动后端服务
```bash
cd backend
npm install
npm start
# 服务运行在 http://localhost:3000
```

### 2. 运行小程序
1. 使用**微信开发者工具**打开 `miniprogram/` 目录
2. 编辑 `miniprogram/app.js`，将 `BASE_URL` 改为你的后端地址：
   ```js
   BASE_URL: 'http://localhost:3000'
   ```
3. 编译预览即可

---

## 🐳 Docker 部署（推荐）

### 使用 docker-compose 一键启动
```bash
docker-compose up -d --build
```

后端服务将在 `3000` 端口启动，数据库文件保存在 `./backend/data/` 目录（便于备份）。

---

## 📖 部署到群晖 NAS + 花生壳外网访问

详细步骤请参考 **[DEPLOY.md](./DEPLOY.md)**

---

## 🛠️ 技术栈

| 模块 | 技术 |
|------|------|
| 前端 | 微信小程序原生开发 (WXML/WXSS/JS) |
| 后端 | Node.js + Express.js 4 |
| 数据库 | SQLite3 (better-sqlite3) |
| 容器化 | Docker + Docker Compose |
| 外网穿透 | 花生壳 (或其他内网穿透工具) |

---

## 📝 License

MIT
