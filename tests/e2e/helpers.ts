import { expect, type Page } from '@playwright/test';

export const SHOTS = 'tests/e2e/.results/shots';

/** 收集页面异常与失败的请求：测试结束时都应为空 */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // 404 由下面的 response 监听带上 URL 报告
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${decodeURIComponent(new URL(r.url()).pathname)}`);
  });
  return errors;
}

export async function enterAsNewPlayer(page: Page, name = 'Tester'): Promise<void> {
  await page.goto('./');
  await expect(page.locator('.splash')).toBeVisible();
  await page.mouse.click(400, 400);
  await expect(page.locator('.profiles')).toBeVisible();
  await page.locator('#profile-name').fill(name);
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  // New installs default to Chinese; the existing regression suite deliberately exercises English.
  await page.getByRole('button', { name: '设置', exact: true }).click();
  await page.getByRole('radio', { name: 'English', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeVisible();
}

/** 打开开发者选项后开始新游戏，并用剧情调试器跳到指定节点 */
export async function jumpTo(page: Page, scene: string, stitch: string): Promise<void> {
  await page.getByRole('button', { name: 'Settings' }).click();
  const devTools = page.getByRole('switch', { name: /Developer tools/ });
  await expect(async () => {
    if (!(await devTools.isChecked())) await devTools.click({ force: true });
    await expect(devTools).toBeChecked({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New Game' }).click();
  await expect(page.locator('.dialog-box')).toBeVisible({ timeout: 20_000 });
  // 开场几句会发放初始卡组，战斗选牌需要它
  const granted = page.locator('.toast', { hasText: 'New cards' });
  for (let i = 0; i < 20 && !(await granted.count()); i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
  await expect(granted).toBeVisible();
  await page.keyboard.press('F8');
  const panel = page.locator('.debug');
  await expect(panel).toBeVisible();
  await panel.locator('select').first().selectOption(scene);
  await panel.locator('input[list="debug-stitches"]').fill(stitch);
  await panel.getByRole('button', { name: 'Jump' }).click();
  await expect(panel).toHaveCount(0);
}
