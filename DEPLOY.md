# 📦 群晖 NAS + Docker + 花生壳 部署指南

本文档介绍如何将射箭记分系统后端服务部署到群晖 NAS，并通过花生壳实现外网访问，使微信小程序可以在外网使用。

---

## 📋 准备工作

1. **群晖 NAS**：已安装 DSM 7.x，Docker 套件已启用
2. **花生壳账号**：注册并开通内网穿透服务（推荐付费版，稳定且带 HTTPS）
   - 官网：https://hsk.oray.com/
3. **SSH 访问权限**：群晖控制面板 -> 终端机和 SNMP -> 启用 SSH
4. **微信小程序**：已在公众平台注册，知道自己的 AppID（用于配置合法域名）

---

## 步骤一：在群晖上部署后端服务

### 方法 A：使用 Docker Manager 界面（推荐新手）

1. **上传项目文件到群晖**
   - 在群晖 File Station 中新建共享文件夹，例如 `docker/archery-scoring`
   - 将本项目的 `backend/` 目录和 `docker-compose.yml` 上传进去
   - 确保目录结构如下：
     ```
     /docker/archery-scoring/
     ├── docker-compose.yml
     └── backend/
         ├── Dockerfile
         ├── package.json
         ├── server.js
         ├── db.js
         └── data/   (会自动创建)
     ```

2. **使用 Docker Compose 启动**
   - 群晖套件中心安装 **Container Manager** (原 Docker)
   - 打开 Container Manager -> 项目 -> 新建
   - 项目名称：`archery-scoring`
   - 路径：选择刚才的 `/docker/archery-scoring`
   - Source：选择 `docker-compose.yml`
   - 点击下一步并完成，等待自动构建和启动

3. **验证本地服务是否正常**
   - 容器启动后，在浏览器访问：`http://群晖IP:3000/api/health`
   - 应该返回：`{"status":"ok","message":"射箭记分系统后端服务正常"}`

### 方法 B：使用 SSH + 命令行

```bash
# 1. SSH 登录群晖
ssh your-user@群晖IP

# 2. 进入项目目录
cd /volume1/docker/archery-scoring

# 3. 启动服务
docker-compose up -d --build

# 4. 查看日志
docker-compose logs -f
```

---

## 步骤二：配置花生壳内网穿透

### 花生壳管理后台配置
1. 登录花生壳控制台：https://console.oray.com/
2. 进入 **内网穿透** -> **映射列表** -> **添加映射**
3. 填写配置：
   | 配置项 | 填写内容 | 说明 |
   |--------|----------|------|
   | 映射名称 | `archery-api` | 随便填 |
   | 应用类型 | `HTTPS` (推荐) 或 `HTTP` | 微信小程序要求 HTTPS |
   | 外网域名 | 选择你已有的壳域名 | 例如 `xxx.oicp.vip` |
   | 外网端口 | `Https 443` (随机或固定) | 付费版可固定端口 |
   | 内网主机 | 群晖的局域网 IP | 例如 `192.168.1.100` |
   | 内网端口 | `3000` | 后端服务端口 |
4. 点击确定保存

### 验证外网访问
1. 花生壳后台查看映射状态应为 **在线**
2. 手机（切 4G/5G，不要用和 NAS 同一个 WiFi）浏览器访问：
   ```
   https://你的壳域名/api/health
   ```
   返回 ok 即说明外网访问成功。

> 💡 **HTTPS 提示**：微信小程序上线必须使用 HTTPS 合法域名。花生壳付费版自带壳域名 HTTPS 证书，直接可用。如果用免费版或自己的域名，需额外配置 SSL 证书（可用 Let's Encrypt + Nginx 反向代理）。

---

## 步骤三：修改小程序配置 & 添加合法域名

### 3.1 修改小程序 API 地址
编辑 `miniprogram/app.js`：
```js
BASE_URL: 'https://你的花生壳壳域名'
// 例如：'https://archery.xxx.oicp.vip'
```

### 3.2 微信公众平台配置合法域名
1. 登录 https://mp.weixin.qq.com
2. 进入 **开发** -> **开发管理** -> **开发设置**
3. 找到 **服务器域名** 模块，点击修改
4. 在 **request 合法域名** 中添加你的域名：
   ```
   https://你的花生壳壳域名
   ```
5. 保存

---

## 步骤四：使用微信开发者工具上传小程序

1. 用微信开发者工具打开 `miniprogram/` 目录
2. 在右上角点击 **上传**
3. 填写版本号（如 1.0.0）和备注
4. 登录公众平台 -> **版本管理**，将开发版提交为体验版或正式版审核

---

## 🛡️ 进阶：建议的安全加固

### 1. 修改后端监听端口（可选）
编辑 `docker-compose.yml`，例如把 3000 改为其他端口：
```yaml
ports:
  - "8080:3000"   # 左边改，右边别改
```
花生壳内网端口同步改为 `8080`。

### 2. 定时备份数据库
数据库文件保存在：
```
/volume1/docker/archery-scoring/backend/data/archery.db
```
建议用群晖的 **Hyper Backup** 套件定时备份整个 `backend/data/` 目录。

### 3. API 鉴权（可选增强）
当前版本 API 未设鉴权（方便个人使用）。如果担心被刷，可以在 `backend/server.js` 中加入简单的 Token 校验：

```js
// 所有请求前加一层校验
app.use((req, res, next) => {
  const token = req.headers['x-access-token'];
  if (token !== '你自己的长密码') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});
```
然后在 `miniprogram/utils/api.js` 的 request header 中加上这个 token。

---

## ❓ 常见问题

**Q: 花生壳映射后访问不了？**
- 检查群晖防火墙：控制面板 -> 安全性 -> 防火墙，放行 3000 端口
- 检查路由器是否限制了 NAS 的出站流量
- 花生壳客户端需要在群晖上运行（通过 Docker 或套件安装花生壳）

**Q: 小程序 request 合法域名校验失败？**
- 开发阶段可在开发者工具右上角「详情 -> 本地设置」勾选「不校验合法域名...」
- 正式版必须在公众平台配置且域名必须为 HTTPS

**Q: Docker 容器启动后很快就退出？**
- 查看日志：`docker logs archery-scoring-backend`
- 最常见原因：`backend/data` 目录没有写入权限，右键该目录 -> 属性 -> 给 everyone 读写权限

---

## 🔧 运维常用命令

```bash
# 重启服务
docker-compose restart

# 查看日志
docker-compose logs -f --tail=200

# 停止服务
docker-compose down

# 更新代码后重新构建
docker-compose up -d --build
```
