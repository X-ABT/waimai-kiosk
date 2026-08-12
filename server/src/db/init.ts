import type { Db } from './pool';

/**
 * 初始化 PostgreSQL 表结构与无破坏性迁移。
 * - CREATE TABLE IF NOT EXISTS 幂等
 * - 迁移用 PG 原生 ADD COLUMN IF NOT EXISTS, 替代 SQLite 时代的 pragma table_info 检查
 * - SERIAL PRIMARY KEY 替代 INTEGER PRIMARY KEY AUTOINCREMENT
 * - DOUBLE PRECISION 替代 REAL(pg 驱动对 DOUBLE PRECISION 返回 number, NUMERIC 会返回 string)
 */
export async function initDb(db: Db): Promise<void> {
  // 单条 run 对应单条语句（pg 不支持一条 query 里多条语句）
  await db.run(`CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    price DOUBLE PRECISION NOT NULL,
    image_url TEXT,
    specs TEXT,
    is_available INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_no TEXT NOT NULL UNIQUE,
    total_price DOUBLE PRECISION NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    spec TEXT,
    price DOUBLE PRECISION NOT NULL,
    quantity INTEGER DEFAULT 1,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await db.run(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`);
  await db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`);
  await db.run(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`);

  // 无破坏性迁移：为 orders 表新增列（如果不存在）
  await db.run(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS dine_type TEXT DEFAULT 'dine_in'`);
  await db.run(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS packaging_fee DOUBLE PRECISION DEFAULT 0`);

  console.log('[DB] 数据库表初始化完成');
}
