# 自助点餐系统

多端协同的外卖/自助点餐解决方案，包含顾客点餐终端、厨房出餐看板和后端管理。

## 项目结构

```
├── server/          # Express + SQLite + Socket.IO 后端
├── client-admin/    # 后台管理端（React + Ant Design）
├── client-kiosk/    # 顾客点餐终端（React + Tailwind CSS）
├── client-kitchen/  # 厨房出餐看板（React + Tailwind CSS）
└── shared/          # 共享 TypeScript 类型定义
```

## 快速开始

### 1. 安装依赖

```bash
cd server && npm install
cd ../client-admin && npm install
cd ../client-kiosk && npm install
cd ../client-kitchen && npm install
```

### 2. 启动服务

**启动后端：**
```bash
cd server
npm run dev
```
服务默认运行在 http://localhost:3000

**启动前端（3 个终端）：**
```bash
# 后台管理 - http://localhost:5175
cd client-admin && npm run dev

# 点餐终端 - http://localhost:5173
cd client-kiosk && npm run dev

# 厨房看板 - http://localhost:5174
cd client-kitchen && npm run dev
```

## 跨设备使用（同一 WiFi）

系统默认仅本机可用。如需让点餐平板/手机在同一 WiFi 下直接访问电脑上运行的三端，无需安装任何软件，浏览器直接访问电脑的局域网 IP 即可。

### 1. 启动系统

双击 `start.bat`，启动后会自动探测并显示本机局域网 IP 及跨设备访问地址，例如：

```
点餐终端: http://192.168.1.5:5173
厨房看板: http://192.168.1.5:5174
后台管理: http://192.168.1.5:5175
```

### 2. 放行防火墙（只需一次）

首次跨设备访问前，以管理员身份打开命令行，执行一次：

```bat
netsh advfirewall firewall add rule name="外卖点餐系统" dir=in action=allow protocol=TCP localport=3000,5173,5174,5175
```

放行后，局域网内任何设备访问 `http://电脑局域网IP:5173`（点餐）、`:5174`（厨房看板）、`:5175`（管理端）即可使用。后端已自动放行 `192.168.x.x`、`10.x.x.x`、`172.16-31.x.x` 私网段来源，无需额外配置。

### 3.（可选）固定本机 IP

路由器默认动态分配 IP，电脑重启或重连 WiFi 后局域网 IP 可能变化，导致平板上收藏的地址失效。如需长期固定，可在"控制面板 → 网络和共享中心 → 更改适配器设置"中为当前网卡设置静态 IP（与路由器同网段、避开 DHCP 地址池），或在路由器后台为该电脑绑定静态 DHCP。

## 技术栈

- **后端**: Express.js + better-sqlite3 + Socket.IO
- **管理端**: React + TypeScript + Ant Design + Vite
- **点餐端**: React + TypeScript + Tailwind CSS + Vite
- **厨房端**: React + TypeScript + Tailwind CSS + Vite

## 环境变量

参见 `.env` 文件，支持配置端口、数据库路径、CORS 和速率限制。

---

## 云端部署（Render）

系统支持部署到 Render 云平台（免费额度即可），公网访问地址：

| 页面 | 地址 |
| --- | --- |
| 首页导航 | `https://你的域名.onrender.com/` |
| 点餐终端 | `https://你的域名.onrender.com/kiosk` |
| 厨房看板 | `https://你的域名.onrender.com/kitchen` |
| 后台管理 | `https://你的域名.onrender.com/admin` |

> 部署形态为**单 Web Service 整合**：一个后端服务同时托管三端页面与 API，无需独立前端服务。

### 第一步：上传代码到 GitHub

1. 打开 [github.com](https://github.com)，点击右上角 **New repository**（新建仓库）
2. 仓库名随意（如 `waimai-kiosk`），选择 **Private**（私有），**不要勾选** README/.gitignore（避免冲突），点击 **Create repository**
3. 仓库创建后，复制页面上的仓库地址（形如 `https://github.com/你的用户名/waimai-kiosk.git`）
4. 在项目根目录打开命令行，依次执行（把地址换成你自己的）：

```bash
git add .
git commit -m "init: 自助点餐系统（支持 Render 部署）"
git branch -M main
git remote add origin https://github.com/你的用户名/waimai-kiosk.git
git push -u origin main
```

> 推送时 GitHub 会要求登录（浏览器弹窗或输入用户名/Token），按提示完成即可。

### 第二步：Render 一键部署（Blueprint）

1. 打开 [render.com](https://render.com)，用 GitHub 账号注册/登录
2. 点击 **New +** → **Blueprint** → 选择刚上传的仓库
3. 等待自动创建。首次构建约 3-5 分钟，完成后会自动生成 `https://xxx.onrender.com` 域名
4. 浏览器打开该域名即可看到三端入口首页

> 项目内置 `render.yaml` 已配置好：Node 22、免费计划、构建命令 `node scripts/build-deploy.js`、启动命令 `npm run start:server`、健康检查 `/api/health`。

### 手动创建服务（可选，与 Blueprint 二选一）

若不想用 Blueprint，可手动创建 Web Service：
- **Source**：选择 GitHub 仓库
- **Runtime**：Node
- **Build Command**：`node scripts/build-deploy.js`
- **Start Command**：`npm run start:server`
- **Instance Type**：Free
- 环境变量添加 `NODE_VERSION=22`

### 免费层注意事项

- **休眠唤醒**：免费实例 15 分钟无访问会休眠，再次访问需等待数秒唤醒，页面会自动重连（Socket.IO 已配置自动重连）
- **数据丢失**：免费实例磁盘是临时的，重新部署或休眠重建后，订单/菜品配置会恢复为初始数据（种子数据自动重建）。如需持久化，后续可接入 Render 免费 PostgreSQL
- **WebSocket**：Socket.IO 已配置心跳（25s），低于 Render 代理空闲超时（55s），实时链路稳定
- **本地开发不受影响**：`npm run dev` 四端开发方式保持不变，`npm run build:deploy` 仅用于生产构建

### 本地构建验证（可选）

```bash
npm run build:deploy   # 构建 server + 三端前端，产物整合到 server/dist
npm run start:server   # 以生产模式启动，访问 http://localhost:3000
```
