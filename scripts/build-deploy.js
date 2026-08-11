/**
 * 生产构建部署脚本（跨平台，Node 原生实现，无第三方依赖）
 *
 * 流程：
 *  1. 安装并构建后端 server（tsc 输出到 server/dist）
 *  2. 依次安装并构建三个前端（vite build，输出各自 dist）
 *  3. 拷贝前端产物到 server/dist/public/{kiosk,kitchen,admin}
 *  4. 生成首页导航页 server/dist/public/index.html
 *  5. 确保 server/dist/data 目录存在（SQLite 数据库目录，双保险）
 *
 * 任一步失败立即终止并返回非零退出码（Render 构建失败即部署失败自动回滚）。
 * 用法：node scripts/build-deploy.js   （等价 npm run build:deploy）
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

/**
 * 递归删除目录（自实现）。
 * 不使用 fs.rmSync/fs.cpSync：在部分 Windows + 中文路径环境会触发 Node native 崩溃
 * （STATUS_STACK_BUFFER_OVERRUN），自实现逐条目遍历在 Windows/Linux 上均稳定。
 */
function removeDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removeDir(p);
    } else {
      fs.unlinkSync(p);
    }
  }
  fs.rmdirSync(dir);
}

/** 递归复制目录（自实现，替代 fs.cpSync）。 */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function run(cmd, args, opts = {}) {
  const label = opts.label || `${cmd} ${args.join(' ')}`;
  console.log(`\n========================================`);
  console.log(`  >>> ${label}`);
  console.log(`========================================`);
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: true,
    cwd: opts.cwd || ROOT,
  });
  if (result.status !== 0) {
    console.error(`\n[FAIL] ${label} 失败（退出码 ${result.status}），终止构建。`);
    process.exit(result.status || 1);
  }
}

// 1. 构建后端
run('npm', ['install'], { label: 'server: npm install', cwd: path.join(ROOT, 'server') });
run('npm', ['run', 'build'], { label: 'server: tsc build', cwd: path.join(ROOT, 'server') });

// 2. 构建三个前端
const apps = [
  { dir: 'client-kiosk', out: 'kiosk' },
  { dir: 'client-kitchen', out: 'kitchen' },
  { dir: 'client-admin', out: 'admin' },
];
for (const app of apps) {
  // 预清空旧构建产物：vite 检测到 outDir 不存在时跳过 emptyOutDir 删除，
  // 既保证产物干净，也避免 vite 批量删除触发部分环境的安全删除保护
  removeDir(path.join(ROOT, app.dir, 'dist'));
  run('npm', ['install'], { label: `${app.dir}: npm install`, cwd: path.join(ROOT, app.dir) });
  run('npm', ['run', 'build'], { label: `${app.dir}: vite build`, cwd: path.join(ROOT, app.dir) });
}

// 3. 拷贝前端产物到 server/dist/server/public（先清空再拷贝，避免旧产物残留）
// 注意：server tsconfig rootDir:".." + include shared 导致编译输出为 dist/server/src，
// 运行时 __dirname = server/dist/server/src，静态目录 = server/dist/server/public（index.ts 用 ../public 定位）
const publicDir = path.join(ROOT, 'server', 'dist', 'server', 'public');
removeDir(publicDir);
fs.mkdirSync(publicDir, { recursive: true });

for (const app of apps) {
  const src = path.join(ROOT, app.dir, 'dist');
  if (!fs.existsSync(path.join(src, 'index.html'))) {
    console.error(`[FAIL] 前端构建产物不存在: ${src}`);
    process.exit(1);
  }
  const dest = path.join(publicDir, app.out);
  copyDir(src, dest);
  const destOk = fs.existsSync(path.join(dest, 'index.html'));
  let destFiles = 'N/A';
  try {
    destFiles = fs.readdirSync(dest).join(',');
  } catch (e) {
    destFiles = `ERR:${e.message}`;
  }
  console.log(`[OK] ${app.dir} -> ${dest} | index.html:${destOk} | files:[${destFiles}]`);
}

// 4. 生成首页导航页（三端入口）
const landingHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>自助点餐系统 · Self-Service Ordering System</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'PingFang SC', 'Microsoft YaHei', -apple-system, sans-serif;
      background: linear-gradient(160deg, #FFF8F3 0%, #FFFFFF 55%, #FFF0E6 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #1F2937;
      padding: 32px 16px;
    }
    .wrap { max-width: 960px; width: 100%; text-align: center; }
    .logo { font-size: 52px; line-height: 1; margin-bottom: 16px; }
    h1 {
      font-size: 28px;
      font-weight: 600;
      letter-spacing: 1px;
      margin-bottom: 8px;
      background: linear-gradient(135deg, #FF6B35, #FF8C42);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .sub { font-size: 14px; color: #6B7280; margin-bottom: 40px; }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    .card {
      background: #FFFFFF;
      border-radius: 16px;
      padding: 32px 20px 24px;
      text-decoration: none;
      color: inherit;
      border: 1px solid rgba(255, 107, 53, 0.12);
      box-shadow: 0 4px 16px rgba(255, 107, 53, 0.06);
      transition: transform .2s ease, box-shadow .2s ease;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .card:hover {
      transform: translateY(-6px);
      box-shadow: 0 12px 32px rgba(255, 107, 53, 0.16);
    }
    .icon { font-size: 44px; }
    .name { font-size: 17px; font-weight: 600; }
    .desc { font-size: 13px; color: #6B7280; line-height: 1.5; min-height: 56px; }
    .en { color: #6B7280; -webkit-text-fill-color: #6B7280; font-size: 12px; font-weight: 400; letter-spacing: 0; }
    .en-inline { margin-left: 8px; }
    .en-line { display: block; margin-top: 2px; }
    .btn {
      margin-top: auto;
      padding: 8px 28px;
      border-radius: 999px;
      background: linear-gradient(135deg, #FF6B35, #FF8C42);
      color: #fff;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
    }
    .btn .en { color: rgba(255, 255, 255, 0.92); -webkit-text-fill-color: rgba(255, 255, 255, 0.92); font-size: 12px; margin-left: 6px; }
    .footer { margin-top: 40px; font-size: 12px; color: #9CA3AF; }
    @media (max-width: 720px) {
      .cards { grid-template-columns: 1fr; gap: 14px; }
      .card { flex-direction: row; justify-content: flex-start; text-align: left; padding: 20px; }
      .desc { min-height: auto; }
      .btn { margin-top: 0; margin-left: auto; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="logo">🍔</div>
    <h1>自助点餐系统<span class="en en-inline">Self-Service Ordering System</span></h1>
    <p class="sub">请选择要进入的端 · 一台设备一个入口<br><span class="en en-line">Please select a terminal · One device, one entry</span></p>
    <div class="cards">
      <a class="card" href="/kiosk">
        <div class="icon">📱</div>
        <div class="name">点餐终端<span class="en en-line">Ordering Terminal</span></div>
        <div class="desc">平板 / 手机自助点餐，下单后实时推送厨房<span class="en en-line">Self-service ordering on tablet &amp; phone; orders pushed to kitchen in real time</span></div>
        <div class="btn">进入点餐<span class="en">Order Now</span></div>
      </a>
      <a class="card" href="/kitchen">
        <div class="icon">👨‍🍳</div>
        <div class="name">厨房看板<span class="en en-line">Kitchen Display</span></div>
        <div class="desc">实时接收新订单，标记制作进度<span class="en en-line">Receive new orders in real time &amp; track preparation progress</span></div>
        <div class="btn">进入厨房<span class="en">Enter Kitchen</span></div>
      </a>
      <a class="card" href="/admin">
        <div class="icon">⚙️</div>
        <div class="name">后台管理<span class="en en-line">Admin Console</span></div>
        <div class="desc">管理菜品分类、商品、订单与系统设置<span class="en en-line">Manage categories, items, orders &amp; system settings</span></div>
        <div class="btn">进入后台<span class="en">Enter Admin</span></div>
      </a>
    </div>
    <div class="footer">© 自助点餐系统 · Self-Service Ordering System · Render Cloud</div>
  </div>
</body>
</html>
`;
fs.writeFileSync(path.join(publicDir, 'index.html'), landingHtml);
console.log('[OK] 首页导航页 -> server/dist/server/public/index.html');

// 5. 确保数据库目录存在（init.ts 生产路径为 server/dist/data/kiosk.db，此处双保险）
const dataDir = path.join(ROOT, 'server', 'dist', 'data');
fs.mkdirSync(dataDir, { recursive: true });

console.log(`\n========================================`);
console.log(`  [DONE] 生产构建完成，可执行启动：npm run start:server`);
console.log(`========================================`);
