const fs = require('fs');
const path = require('path');

const cacheDir = path.join(__dirname, 'client-admin', 'node_modules', '.vite');
if (fs.existsSync(cacheDir)) {
  fs.rmSync(cacheDir, { recursive: true, force: true });
  console.log('已删除: ' + cacheDir);
} else {
  console.log('目录不存在: ' + cacheDir);
}
