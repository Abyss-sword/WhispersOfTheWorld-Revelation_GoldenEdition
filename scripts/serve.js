/**
 * 本地游戏服务器：托管构建目录并自动打开浏览器
 * 用法：node scripts/serve.js [端口]
 *
 * 端口必须固定：浏览器的 localStorage（玩家档案、存档、设置）按端口隔离，换端口等于换了一套空存档
 * 默认读取 dist。测试可以设置 WOTWR_SERVE_ROOT=dist-e2e，不能指向其他目录。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rootName = process.env.WOTWR_SERVE_ROOT || 'dist';
if (rootName !== 'dist' && rootName !== 'dist-e2e') {
  console.error(`服务器只读取 dist 或 dist-e2e，当前是 ${rootName}`);
  process.exit(1);
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', rootName);
const PORT = Number(process.argv[2]) || 47821;
const HOST = '127.0.0.1';
const SERVER_TAG = 'wotw-game-server';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  const build = rootName === 'dist-e2e' ? 'npm run build:e2e' : 'npm run build';
  console.error(`未找到 ${rootName}/index.html，请先运行 ${build}`);
  process.exit(1);
}

function isInside(root, target) {
  const relative = path.relative(root, path.resolve(target));
  if (relative === '') return true;
  if (path.isAbsolute(relative)) return false;
  return relative.split(/[/\\]/)[0] !== '..';
}

function headerText(value) {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function handle(req, res) {
  let filePath;
  try {
    filePath = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (!isInside(ROOT, filePath)) {
    res.writeHead(403, { 'X-Served-By': SERVER_TAG, 'X-Wotw-Root': rootName });
    return res.end();
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
    }
    if (err || !stat) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Served-By': SERVER_TAG,
        'X-Wotw-Root': rootName,
      });
      return res.end('404 Not Found');
    }

    const headers = {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      // 构建产物带内容哈希，可长期缓存；其余文件每次校验
      'Cache-Control': /[\\/]assets[\\/][^\\/]+-[\w-]{8}\.(js|css)$/.test(filePath) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Served-By': SERVER_TAG,
      'X-Wotw-Root': rootName,
    };

    // 音视频拖动进度依赖 Range 请求
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }

    res.writeHead(200, { ...headers, 'Content-Length': stat.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"`
    : `xdg-open "${url}"`;
  exec(cmd);
}

const GAME_URL = `http://${HOST}:${PORT}/`;

/**
 * 检查端口上是否已经运行着本游戏的服务器（例如重复双击了启动脚本）
 */
function readRunningServer(callback) {
  const req = http.request(GAME_URL, { method: 'HEAD', timeout: 1500 }, (res) => {
    res.resume();
    callback(headerText(res.headers['x-served-by']) === SERVER_TAG, headerText(res.headers['x-wotw-root']));
  });
  req.on('timeout', () => req.destroy());
  req.on('error', () => callback(false, ''));
  req.end();
}

const server = http.createServer(handle);
server.once('error', (e) => {
  if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') {
    console.error('服务器启动失败：', e.message);
    process.exit(1);
  }
  readRunningServer((ours, root) => {
    if (ours && root === rootName) {
      console.log(`游戏服务器已在运行，直接打开：${GAME_URL}`);
      if (!process.env.NO_OPEN) openBrowser(GAME_URL);
      process.exit(0);
    }
    if (ours) {
      console.error(`端口 ${PORT} 上的游戏服务器正在读取 ${root || '未知目录'}，这一次需要 ${rootName}。`);
      console.error('请先关闭那个窗口，再重新启动。');
      process.exit(1);
    }
    console.error(`端口 ${PORT} 被其他程序占用或被系统保留，游戏无法启动。`);
    console.error('请关闭占用该端口的程序后重试。');
    console.error('不建议改用其他端口：玩家档案和存档按端口保存，换端口后原来的存档将看不到。');
    process.exit(1);
  });
});
server.listen(PORT, HOST, () => {
  console.log(`游戏已启动：${GAME_URL}`);
  console.log('关闭此窗口即可退出游戏服务器');
  if (!process.env.NO_OPEN) openBrowser(GAME_URL);
});
