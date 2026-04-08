# 🍹 拾光调饮 - 1Panel 部署指南

本文档将指导您如何将拾光调饮系统部署到 1Panel 服务器上，并使用域名访问。

## 📋 部署前准备

### 环境要求

- ✅ 已安装 1Panel 的 Linux 服务器
- ✅ 域名（已解析到服务器 IP）
- ✅ 服务器 root 或 sudo 权限
- ✅ GitHub 仓库访问权限

### 需要安装的服务

1. **MySQL 5.7+**（数据库）
2. **Node.js 14+**（后端运行环境）
3. **Nginx**（Web 服务器和反向代理）

---

## 🚀 第一步：1Panel 服务安装

### 1.1 安装 MySQL

1. 登录 1Panel 管理面板
2. 点击左侧菜单 **「网站」** → **「数据库」**
3. 点击 **「创建数据库」**
4. 填写信息：
   - 数据库名称：`beer`
   - 用户名：`beer`
   - 密码：`123456`（或您的强密码）
5. 点击 **「确认」** 创建

### 1.2 安装 Node.js

1. 在 1Panel 中，点击 **「软件商店」**
2. 搜索 **「Node.js」**
3. 选择版本（推荐 Node.js 16 或 18）
4. 点击 **「安装」**

### 1.3 确保 Nginx 已安装

- 1Panel 默认已安装 Nginx，无需额外操作

---

## 📦 第二步：拉取代码

### 2.1 创建网站目录

在服务器上创建项目目录：

```bash
# 通过 SSH 登录服务器
ssh root@您的服务器IP

# 创建项目目录
mkdir -p /www/wwwroot/shiguang-tiaoyin
cd /www/wwwroot/shiguang-tiaoyin
```

### 2.2 克隆 GitHub 仓库

```bash
# 克隆仓库
git clone https://github.com/3088526206/shiguang-tiaoyin-system.git .

# 如果需要更新代码
git pull origin main
```

---

## ⚙️ 第三步：配置后端

### 3.1 进入后端目录

```bash
cd /www/wwwroot/shiguang-tiaoyin/backend
```

### 3.2 安装后端依赖

```bash
npm install
```

### 3.3 配置环境变量

复制 `.env` 示例文件并编辑：

```bash
# 如果没有 .env 文件，创建一个
cat > .env << 'EOF'
DB_HOST=localhost
DB_PORT=3306
DB_USER=beer
DB_PASSWORD=123456
DB_NAME=beer
PORT=3002
EOF

# 编辑配置（如果需要）
vi .env
```

**注意**：根据您的实际数据库配置修改 `DB_PASSWORD`。

### 3.4 初始化数据库

```bash
node init-db.js
```

这将创建所有数据表并插入初始数据。

---

## 🎨 第四步：构建前端

### 4.1 回到项目根目录

```bash
cd /www/wwwroot/shiguang-tiaoyin
```

### 4.2 安装前端依赖

```bash
npm install
```

### 4.3 配置 API 地址

编辑 `src/api/index.js`，将 API 地址修改为您的域名：

```javascript
// 开发环境（本地开发用）
const DEV_API_URL = 'http://localhost:3002';

// 生产环境（部署用 - 修改为您的域名）
const PROD_API_URL = 'https://您的域名.com/api';

export const API_BASE_URL = import.meta.env.DEV ? DEV_API_URL : PROD_API_URL;
```

### 4.4 构建前端项目

```bash
npm run build
```

构建完成后，会在项目根目录生成 `dist/` 文件夹。

---

## 🌐 第五步：1Panel 网站配置

### 🤔 为什么用"纯静态"而不是 Node.js？

我们的项目分为两部分：
- **前端**：Vue 构建的静态文件（`dist/` 目录）→ 用 Nginx 提供
- **后端**：Node.js 应用 → 用 PM2 独立运行（第六步配置）

所以前端网站选择"纯静态"是正确的！

### 5.1 创建网站（前端静态文件）

1. 登录 1Panel 面板
2. 点击 **「网站」** → **「创建网站」**
3. 选择 **「反向代理」** 或 **「纯静态」**（我们先创建静态网站）
4. 填写信息：
   - 域名：`您的域名.com`（如 `shiguang.example.com`）
   - 根目录：`/www/wwwroot/shiguang-tiaoyin/dist`
   - PHP版本：纯静态
5. 点击 **「确认」** 创建

### 5.2 配置 SSL 证书（HTTPS）

1. 在网站列表中找到刚创建的网站
2. 点击 **「设置」** → **「SSL」**
3. 选择 **「Let's Encrypt」**（免费证书）
4. 填写您的邮箱，点击 **「申请」**
5. 等待证书颁发完成，开启 **「强制 HTTPS」**

---

## 🔌 第六步：配置后端服务

### 6.1 使用 PM2 管理后端进程

首先全局安装 PM2：

```bash
npm install -g pm2
```

### 6.2 启动后端服务

```bash
cd /www/wwwroot/shiguang-tiaoyin/backend

# 使用 PM2 启动
pm2 start app.js --name shiguang-backend

# 设置开机自启
pm2 startup
pm2 save

# 查看运行状态
pm2 status
pm2 logs shiguang-backend
```

### 6.3 常用 PM2 命令

```bash
# 查看日志
pm2 logs shiguang-backend

# 重启服务
pm2 restart shiguang-backend

# 停止服务
pm2 stop shiguang-backend

# 删除服务
pm2 delete shiguang-backend
```

---

## 🔄 第七步：配置 Nginx 反向代理

### 7.1 修改网站配置

在 1Panel 中：

1. 点击网站的 **「设置」** → **「配置文件」**
2. 将配置修改为以下内容：

```nginx
server {
    listen 80;
    listen 443 ssl http2;
    server_name 您的域名.com;
    
    # SSL 证书配置（1Panel 会自动配置）
    ssl_certificate /www/server/panel/vhost/cert/您的域名.com/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/您的域名.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # 前端静态文件
    location / {
        root /www/wwwroot/shiguang-tiaoyin/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3002/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket 支持
        proxy_read_timeout 86400;
    }
    
    # Socket.IO 特殊处理
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3002/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_read_timeout 86400;
    }
    
    # 上传文件
    location /uploads/ {
        alias /www/wwwroot/shiguang-tiaoyin/backend/uploads/;
        expires 30d;
    }
    
    # 禁止访问敏感文件
    location ~ /\. {
        deny all;
    }
    
    location ~* \.(env|log|sql)$ {
        deny all;
    }
}
```

### 7.2 保存并重启 Nginx

1. 点击 **「保存」**
2. 1Panel 会自动重载 Nginx 配置

---

## 🧪 第八步：测试部署

### 8.1 检查服务状态

```bash
# 检查 PM2 服务
pm2 status

# 检查后端日志
pm2 logs shiguang-backend --lines 50

# 检查端口是否监听
netstat -tlnp | grep 3002
```

### 8.2 访问网站

在浏览器中访问：

- **首页**：`https://您的域名.com`
- **顾客端**：`https://您的域名.com/customer`
- **叫号展示**：`https://您的域名.com/call-display`
- **管理后台**：`https://您的域名.com/admin`

### 8.3 测试登录

使用默认管理员账号：
- 用户名：`admin`
- 密码：`admin123`

---

## 🔧 常见问题排查

### 问题 1：502 Bad Gateway

**原因**：后端服务未启动

**解决**：
```bash
pm2 restart shiguang-backend
pm2 logs shiguang-backend
```

### 问题 2：数据库连接失败

**检查**：
1. 确认 MySQL 服务运行：`systemctl status mysql`
2. 检查 `backend/.env` 配置
3. 测试数据库连接：
```bash
mysql -ubeer -p123456 -h127.0.0.1 beer
```

### 问题 3：WebSocket 连接失败

**检查**：
- 确认 Nginx 配置中的 `/socket.io/` 路径正确
- 检查后端是否正确启动了 Socket.IO

### 问题 4：图片上传失败

**检查**：
1. 确认 `backend/uploads/` 目录存在且有权限：
```bash
mkdir -p /www/wwwroot/shiguang-tiaoyin/backend/uploads
chmod 755 /www/wwwroot/shiguang-tiaoyin/backend/uploads
chown -R www:www /www/wwwroot/shiguang-tiaoyin/backend/uploads
```
2. 检查 Nginx 配置中的 `/uploads/` 路径

---

## 📊 更新部署

当代码更新时，执行以下步骤：

### 1. 拉取最新代码

```bash
cd /www/wwwroot/shiguang-tiaoyin
git pull origin main
```

### 2. 更新依赖（如有）

```bash
# 前端
npm install

# 后端
cd backend
npm install
cd ..
```

### 3. 重新构建前端

```bash
npm run build
```

### 4. 重启后端服务

```bash
pm2 restart shiguang-backend
```

### 5. 检查状态

```bash
pm2 status
pm2 logs shiguang-backend --lines 20
```

---

## 🔐 安全建议

1. **修改默认密码**：登录后立即修改管理员密码
2. **数据库密码**：使用强密码，不要使用 `123456`
3. **防火墙**：只开放必要端口（80、22）
4. **定期备份**：
   - 备份数据库：`mysqldump -ubeer -p beer > backup.sql`
   - 备份上传文件：`tar -czf uploads-backup.tar.gz backend/uploads/`
5. **（可选）HTTPS**：如果您的网站对外公开，建议后续配置 HTTPS 证书以提高安全性

---

## 📞 获取帮助

如果遇到问题：
1. 查看日志：`pm2 logs shiguang-backend`
2. 检查 Nginx 日志：`/www/wwwlogs/您的域名.com.log`
3. 提交 GitHub Issue

---

**祝您部署顺利！** 🍹

