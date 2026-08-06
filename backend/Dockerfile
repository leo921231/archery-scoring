FROM node:18-alpine

WORKDIR /app

# 复制 package 文件
COPY package.json ./

# 安装依赖（sql.js 不需要编译，直接安装即可）
RUN npm install --production

# 复制源代码
COPY . .

# 确保数据目录存在
RUN mkdir -p /app/data

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "server.js"]
