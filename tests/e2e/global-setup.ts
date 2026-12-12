/** 端口与 playwright.config.ts 一致。已有服务器如果读的不是这一轮的目录，立刻失败。 */
const PORT = 47822;

export default async function globalSetup(): Promise<void> {
  const expected = process.env.WOTWR_SERVE_ROOT === 'dist' ? 'dist' : 'dist-e2e';
  let response: Response;
  try {
    response = await fetch(`http://127.0.0.1:${PORT}/`, { method: 'HEAD' });
  } catch {
    // 端口空着时由 Playwright 启动 scripts/serve.js。
    return;
  }
  const root = response.headers.get('x-wotw-root');
  if (root !== expected) {
    throw new Error(`测试服务器读取的是 ${root ?? '未知目录'}，这一轮需要 ${expected}。请关闭占用 ${PORT} 端口的窗口后再跑。`);
  }
}
