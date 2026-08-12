/**
 * PostgreSQL 轻量异步 db 适配层。
 *
 * 统一封装 pg 连接池的 get / all / run / transaction / ping,
 * 让上层路由代码保持与 SQLite 时代一致的调用习惯(只是从同步变异步)。
 *
 * - run() 对 INSERT 自动追加 RETURNING id, 返回 lastInsertRowid, 保持调用方语义
 * - transaction(fn) 使用池中单连接执行 BEGIN/COMMIT/ROLLBACK, 保证原子性
 * - TIMESTAMP 列返回字符串而非 Date 对象, 与 SQLite 行为一致, API 形状不变
 */
import { Pool, types, type QueryResult } from 'pg';
import { config } from '../config';

// TIMESTAMP(1114) / TIMESTAMPTZ(1184) 直接透传字符串, 避免 JSON 输出变成 ISO 时间格式
types.setTypeParser(1114, (v: string) => v);
types.setTypeParser(1184, (v: string) => v);

export interface DbRunResult {
  /** INSERT 自增主键(由 RETURNING id 提供), 非 INSERT 语句为 0 */
  lastInsertRowid: number;
  /** 受影响行数 */
  changes: number;
}

export interface Db {
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<DbRunResult>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
  ping(): Promise<void>;
}

type QueryFn = (sql: string, params?: unknown[]) => Promise<QueryResult>;

const INSERT_RE = /^\s*INSERT/i;

function createDb(query: QueryFn): Db {
  async function run(sql: string, params: unknown[] = []): Promise<DbRunResult> {
    let finalSql = sql;
    if (INSERT_RE.test(sql)) {
      // 追加 RETURNING id, 保持 lastInsertRowid 语义
      finalSql = `${sql.replace(/;\s*$/, '')} RETURNING id`;
    }
    const res = await query(finalSql, params);
    return {
      lastInsertRowid: (res.rows[0]?.id as number) ?? 0,
      changes: res.rowCount ?? 0,
    };
  }

  return {
    get: async (sql, params = []) => (await query(sql, params)).rows[0],
    all: async (sql, params = []) => (await query(sql, params)).rows,
    run,
    ping: async () => {
      await query('SELECT 1');
    },
    transaction: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const txDb = createDb((sql, p) => client.query(sql, p ?? []));
        const result = await fn(txDb);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
  // 云端（存在 DATABASE_URL）启用 SSL：兼容 Render 外部连接串（强制 TLS）与跨区连接
  // 本地 docker-compose 的 postgres 未开 SSL，保持默认关闭
  ...(process.env.DATABASE_URL ? { ssl: { rejectUnauthorized: false } } : {}),
});

pool.on('error', (err) => {
  console.error('[DB] 连接池空闲连接错误:', err.message);
});

/** 全局共享的 db 实例 */
export const db: Db = createDb((sql, params = []) => pool.query(sql, params));

/** 关闭连接池(用于测试与进程优雅退出) */
export async function closeDb(): Promise<void> {
  await pool.end();
}
