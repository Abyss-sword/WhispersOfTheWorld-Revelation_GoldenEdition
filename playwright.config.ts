import { defineConfig } from '@playwright/test';

/**
 * 浏览器测试默认读 dist-e2e。
 * 使用系统自带的 Edge，免去下载 Playwright 浏览器。
 */
const PORT = 47822;
const serveRoot = process.env.WOTWR_SERVE_ROOT === 'dist' ? 'dist' : 'dist-e2e';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'tests/e2e/.results',
  globalSetup: './tests/e2e/global-setup.ts',
  timeout: 60_000,
  fullyParallel: true,
  /* 发布门禁是单线程。三线程只给 npm run test:e2e:parallel，不靠增加重试掩盖断连。 */
  workers: 1,
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    channel: 'msedge',
    viewport: { width: 1600, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node scripts/serve.js ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    env: { NO_OPEN: '1', WOTWR_SERVE_ROOT: serveRoot },
    reuseExistingServer: true,
  },
});
