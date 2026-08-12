export const config = {
  // Render 等云平台会注入 PORT 环境变量，本地开发用 SERVER_PORT 或默认 3000
  port: parseInt(process.env.PORT || process.env.SERVER_PORT || '3000', 10),
  // PostgreSQL 连接串：本地默认连 docker-compose 起的容器；Render 自动注入 DATABASE_URL 覆盖
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgres://kiosk:kiosk123@localhost:5432/kiosk',
  // 兼容旧环境变量（SQLite 时代），已不再使用，仅保留避免误配
  dbPath: process.env.DB_PATH || '',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:5175').split(','),
  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  },
};

/** 判断 hostname 是否为私网 IPv4（192.168.x.x / 10.x.x.x / 172.16-31.x.x） */
function isPrivateIPv4(hostname: string): boolean {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/**
 * 跨设备/同源访问来源判定 —— Express cors 与 Socket.IO cors 的唯一入口。
 * 放行：无 origin（同源请求/非浏览器客户端）、任意 http/https 来源（适配 Render 公网域名与本地多端口）。
 * 保留 isPrivateIPv4 与白名单兜底，便于未来收紧策略时恢复。
 */
export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    // 公网部署：http/https 来源全部放行（系统无认证无敏感数据）
    if (protocol === 'http:' || protocol === 'https:') return true;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    if (isPrivateIPv4(hostname)) return true;
  } catch {
    // origin 无法解析为 URL 时，退化为白名单精确匹配
  }
  return config.corsOrigins.includes(origin);
}
