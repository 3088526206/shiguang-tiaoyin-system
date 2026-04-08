# 🍹 拾光调饮 - 点餐和管理系统

基于 Vue 3 + Vite + Node.js + MySQL 的完整点餐和管理系统，为调饮店提供顾客端、管理后台和叫号展示功能。

## ✨ 功能特性

### 顾客端

- 📱 浏览酒品列表
- 🛒 购物车管理
- 📝 提交订单（支持堂食/带走）
- 🔄 实时订单状态更新

### 管理后台

- 👤 管理员登录
- 📋 订单管理（查看、更新状态、完成、删除）
- 🍷 酒品管理（增删改查、分类管理、图片上传）
- 🏷️ 分类管理（添加、编辑、删除）
- 🔢 序号管理（设置每日序号）
- 📊 实时订单展示

### 叫号展示

- 🔔 制作中订单展示
- ✅ 已完成订单展示
- 🔄 实时状态更新
- 📢 新订单闪烁提醒

## 🛠️ 技术栈

### 前端

- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **路由**: Vue Router 4
- **HTTP客户端**: Axios
- **实时通信**: Socket.IO Client

### 后端

- **运行时**: Node.js
- **Web框架**: Express.js
- **数据库**: MySQL
- **实时通信**: Socket.IO
- **文件上传**: Multer
- **密码加密**: bcryptjs

## 📦 项目结构

```
test_2/
├── src/                          # 前端源代码
│   ├── api/                     # API 封装
│   │   └── index.js
│   ├── router/                  # 路由配置
│   │   └── index.js
│   ├── services/                # 服务层
│   │   └── websocket.js
│   ├── views/                   # 页面组件
│   │   ├── Customer.vue         # 顾客端
│   │   ├── Admin.vue           # 管理后台
│   │   ├── Login.vue           # 登录页
│   │   └── CallDisplay.vue     # 叫号展示
│   ├── App.vue
│   ├── main.js
│   └── style.css
├── backend/                      # 后端源代码
│   ├── config/                  # 配置文件
│   │   ├── database.js         # 数据库配置
│   │   └── upload.js           # 上传配置
│   ├── controllers/             # 控制器
│   │   ├── authController.js
│   │   ├── categoriesController.js
│   │   ├── ordersController.js
│   │   ├── productsController.js
│   │   ├── sequenceController.js
│   │   └── tablesController.js
│   ├── routes/                  # 路由
│   │   ├── auth.js
│   │   ├── categories.js
│   │   ├── init-db.js
│   │   ├── orders.js
│   │   ├── products.js
│   │   ├── sequence.js
│   │   ├── tables.js
│   │   └── upload.js
│   ├── services/                # 服务
│   │   ├── logger.js
│   │   └── websocket.js
│   ├── uploads/                 # 上传文件目录
│   ├── .env                     # 环境变量
│   ├── app.js                   # 后端入口
│   ├── init-db.js               # 数据库初始化
│   └── package.json
├── public/                       # 静态资源
├── vite.config.js               # Vite 配置
├── package.json                 # 前端依赖
└── .gitignore
```

## 🚀 快速开始

### 环境要求

- Node.js >= 14.x
- MySQL >= 5.7
- npm 或 yarn

### 数据库配置

1. 创建 MySQL 数据库和用户：

```sql
CREATE DATABASE beer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'beer'@'localhost' IDENTIFIED BY '123456';
GRANT ALL PRIVILEGES ON beer.* TO 'beer'@'localhost';
FLUSH PRIVILEGES;
```

1. 数据库连接信息（在 `backend/.env` 中配置）：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=beer
DB_PASSWORD=123456
DB_NAME=beer
PORT=3002
```

### 安装依赖

#### 后端依赖

```bash
cd backend
npm install
```

#### 前端依赖

```bash
cd ..  # 回到项目根目录
npm install
```

### 初始化数据库

```bash
cd backend
node init-db.js
```

这将创建所有必要的数据表并插入初始数据。

### 启动项目

#### 方式一：分别启动

**启动后端服务**（终端 1）：

```bash
cd backend
node app.js
```

后端服务将运行在 <http://localhost:3002>

**启动前端开发服务器**（终端 2）：

```bash
npm run dev
```

前端服务将运行在 <http://localhost:3001>

#### 方式二：使用 npm scripts

在项目根目录创建以下脚本（可选）：

```json
{
  "scripts": {
    "dev:backend": "cd backend && node app.js",
    "dev:frontend": "vite",
    "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\""
  }
}
```

### 默认账号

- **管理员账号**: admin
- **管理员密码**: admin123

## 🌐 访问地址

| 页面   | 地址                                   | 说明        |
| ---- | ------------------------------------ | --------- |
| 顾客端  | <http://localhost:3001/customer>     | 点餐页面      |
| 叫号展示 | <http://localhost:3001/call-display> | 订单叫号展示    |
| 管理后台 | <http://localhost:3001/admin>        | 管理后台（需登录） |
| 登录页  | <http://localhost:3001/login>        | 管理员登录     |

## 📊 数据库表结构

### 主要数据表

1. **users** - 用户表（管理员）
2. **categories** - 分类表
3. **products** - 酒品表
4. **orders** - 订单表
5. **order\_items** - 订单项表
6. **daily\_sequence** - 每日序号表
7. **tables** - 餐桌表（可选）

## 🎨 特色功能

### 实时通信

- 使用 WebSocket 实现订单状态实时更新
- 新订单即时推送到管理后台和叫号展示
- 已完成订单高亮闪烁提醒

### 友好的用户界面

- 现代化的渐变配色设计
- 响应式布局，支持多种屏幕尺寸
- 清晰的空状态提示和加载状态
- 圆润的卡片设计，视觉柔和

### 便捷的管理功能

- 酒品图片上传和预览
- 订单状态快速切换
- 批量操作支持
- 数据实时同步

## 🔧 配置说明

### 前端配置

修改 `vite.config.js` 可调整前端运行端口：

```javascript
export default defineConfig({
  server: {
    port: 3001,  // 修改为需要的端口
    // ...
  }
})
```

### 后端配置

修改 `backend/.env` 可调整数据库连接和后端端口：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=beer
DB_PASSWORD=123456
DB_NAME=beer
PORT=3002  # 修改为需要的端口
```

## 📝 开发说明

### 前端开发

- 使用 Vue 3 Composition API
- 组件采用单文件组件 (.vue)
- 样式使用 CSS，支持 scoped
- API 请求统一封装在 `src/api/index.js`

### 后端开发

- 采用 MVC 架构
- 路由分离在 `backend/routes/`
- 业务逻辑在 `backend/controllers/`
- WebSocket 服务在 `backend/services/websocket.js`

## 🐛 常见问题

### 端口被占用

如果 3001 或 3002 端口被占用，可以修改配置文件中的端口号。

### 数据库连接失败

- 确认 MySQL 服务已启动
- 检查数据库连接信息是否正确
- 确认数据库用户权限足够

### 图片上传失败

- 确认 `backend/uploads/` 目录存在且有写权限
- 检查上传文件大小限制

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

***

**拾光调饮** - 让每一杯都充满时光的味道 🍹
