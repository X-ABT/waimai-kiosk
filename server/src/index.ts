import express from 'express';
import cors from 'cors';
import fs from 'fs';
import http from 'http';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { db } from './db/pool';
import { initDb } from './db/init';
import { seedDb } from './db/seed';
import { createCategoryRoutes } from './routes/categories';
import { createProductRoutes } from './routes/products';
import { createOrderRoutes } from './routes/orders';
import { createAdminRoutes } from './routes/admin';
import { initSocket } from './socket/orderSocket';
import { config, isAllowedOrigin } from './config';
import { ApiResponse } from '../../shared/types';

const app = express();
const server = http.createServer(app);

// 中间件
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
app.use(express.json());

// 全局限流
app.use(rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: '请求过于频繁，请稍后再试' },
}));

// 静态文件托管（生产环境：构建产物由 scripts/build-deploy.js 输出到 server/dist/public）
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// WebSocket
initSocket(server);

// 路由（在数据库初始化完成后挂载）
function registerRoutes(): void {
  app.use('/api/categories', createCategoryRoutes(db));
  app.use('/api/products', createProductRoutes(db));
  app.use('/api/orders', createOrderRoutes(db));
  app.use('/api/admin', createAdminRoutes(db));
}

// 健康检查（含数据库探活，Render 以此判断服务是否就绪）
app.get('/api/health', async (_req, res) => {
  try {
    await db.ping();
    res.json({ status: 'ok', db: 'up', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', db: 'down', timestamp: new Date().toISOString() });
  }
});

// 三端前端页面托管（生产环境：仅当对应构建产物存在时挂载，本地 npm run dev 不受影响）
// 产物路径：server/dist/public/{kiosk,kitchen,admin}/index.html
const spaApps: { mountPath: string; dir: string }[] = [
  { mountPath: '/kiosk', dir: 'kiosk' },
  { mountPath: '/kitchen', dir: 'kitchen' },
  { mountPath: '/admin', dir: 'admin' },
];

for (const spa of spaApps) {
  const spaDir = path.join(publicDir, spa.dir);
  if (fs.existsSync(path.join(spaDir, 'index.html'))) {
    console.log(`[Static] 托管 ${spa.mountPath} -> ${spaDir}`);
    app.use(spa.mountPath, express.static(spaDir));
    // SPA 路由回退（Express 4 语法）：前端路由刷新时返回 index.html
    app.get(`${spa.mountPath}/*`, (_req, res) => {
      res.sendFile(path.join(spaDir, 'index.html'));
    });
  }
}

// 全局错误处理
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Error]', err.message);
  const response: ApiResponse = { success: false, message: '服务器内部错误' };
  res.status(500).json(response);
});

/**
 * 数据库初始化（建表 + 种子数据）带重试。
 * 免费版托管 PostgreSQL 冷启动/休眠唤醒最长约 60 秒，期间连接会被拒绝，
 * 直接退出会导致部署失败。最多尝试 maxAttempts 次、每次间隔 5 秒。
 */
async function initDatabaseWithRetry(maxAttempts = 10): Promise<void> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await initDb(db);
      await seedDb(db);
      return;
    } catch (err) {
      console.error(
        `[DB] 第 ${attempt}/${maxAttempts} 次连接失败: ${err instanceof Error ? err.message : err}`
      );
      if (attempt === maxAttempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

async function main(): Promise<void> {
  try {
    // 数据库初始化：建表 + 种子数据（异步，带重试，容忍数据库冷启动）
    await initDatabaseWithRetry();
  } catch (err) {
    console.error('\n[DB] 数据库初始化失败:', err instanceof Error ? err.message : err);
    console.error('[DB] 请确认 PostgreSQL 已启动：');
    console.error('[DB]   本地:  docker compose up -d db   (或按 README 配置 DATABASE_URL)');
    console.error('[DB]   云端:  确认 Render 已注入 DATABASE_URL 环境变量');
    process.exit(1);
  }

  registerRoutes();

  server.listen(config.port, '0.0.0.0', () => {
    console.log(`\n========================================`);
    console.log(`  自助点餐系统后端服务已启动`);
    console.log(`  HTTP 服务: http://localhost:${config.port}`);
    console.log(`  WebSocket: ws://localhost:${config.port}`);
    console.log(`  CORS 来源: 全部 http/https 来源（含公网域名、localhost、私网 IP）`);
    console.log(`  限流: ${config.rateLimit.max} 请求 / ${config.rateLimit.windowMs / 1000}s`);
    console.log(`========================================\n`);
  });
}

main();
