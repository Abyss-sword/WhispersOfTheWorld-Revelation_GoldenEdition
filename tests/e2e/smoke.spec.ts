import { test, expect } from '@playwright/test';
import { SHOTS, watchErrors, enterAsNewPlayer } from './helpers';

test('first launch: splash → create profile → title', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await expect.poll(() => page.locator('.splash-logo').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: `${SHOTS}/01-splash.png` });
  await page.keyboard.press('Enter');
  await expect(page.locator('.profiles')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/02-profiles.png` });
  await page.locator('#profile-name').fill('Alice');
  await page.keyboard.press('Enter');
  await expect(page.locator('.title-screen')).toBeVisible();
  // 没有存档时不显示「继续」，「读取存档」不可用
  await expect(page.getByRole('button', { name: '继续游戏', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '读取存档', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '开始游戏', exact: true })).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/03-title.png` });
  expect(errors).toEqual([]);
});

test('play: advance, quick save, backlog, menu, continue', async ({ page }) => {
  const errors = watchErrors(page);
  await enterAsNewPlayer(page);
  await page.getByRole('button', { name: 'New Game' }).click();
  const text = page.locator('.dialog-box .line-text');
  await expect(text).toBeVisible({ timeout: 20_000 });

  // 推进若干句（开场是视频节点时先跳过）
  for (let i = 0; i < 8; i++) {
    if (await page.locator('.video-layer').isVisible()) await page.locator('.video-skip').click();
    else await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
  }
  if (await page.locator('.video-layer').isVisible()) await page.locator('.video-skip').click();
  await expect(text).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-game.png` });

  await page.keyboard.press('F5');
  await expect(page.locator('.toast', { hasText: 'Quick saved' })).toBeVisible();

  await page.keyboard.press('l');
  await expect(page.locator('.backlog .log-entry').first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/05-backlog.png` });
  await page.keyboard.press('Escape');
  await expect(page.locator('.backlog')).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(page.locator('.game-menu')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/06-menu.png` });
  await page.locator('.game-menu .menu-item.danger').click();
  await page.locator('.confirm .btn.primary').click();
  await expect(page.locator('.title-screen')).toBeVisible();

  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(text).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('save to a manual slot shows a thumbnail', async ({ page }) => {
  const errors = watchErrors(page);
  await enterAsNewPlayer(page);
  await page.getByRole('button', { name: 'New Game' }).click();
  await expect(page.locator('.quick-menu')).toBeVisible({ timeout: 20_000 });
  await page.locator('.quick-menu').getByRole('button', { name: 'Save', exact: true }).click();
  await page.locator('.slot .slot-main').first().click();
  await expect(page.locator('.toast', { hasText: 'Saved' })).toBeVisible();
  await page.locator('.quick-menu').getByRole('button', { name: 'Load', exact: true }).click();
  await expect(page.locator('.slot-thumb img').first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/07-saves.png` });
  expect(errors).toEqual([]);
});

test('menu screens render and language switches to Chinese', async ({ page }) => {
  const errors = watchErrors(page);
  await enterAsNewPlayer(page);
  for (const [label, cls, shot] of [
    ['Achievements', '.achievements-screen', '08-achievements'],
    ['Card Library', '.cards-screen', '09-cards'],
    ['Gallery', '.gallery-screen', '10-music'],
    ['Story', '.story-screen', '15-story'],
    ['About', '.about-screen', '11-about'],
    ['Settings', '.settings-screen', '12-settings'],
  ] as const) {
    await page.getByRole('button', { name: label }).click();
    await expect(page.locator(cls)).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/${shot}.png` });
    if (label !== 'Settings') await page.keyboard.press('Escape');
  }
  await page.getByRole('radio', { name: '中文' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-title-zh.png` });
  expect(errors).toEqual([]);
});

test('stage keeps 16:9 and shows a rotate hint in portrait', async ({ page }) => {
  await enterAsNewPlayer(page);
  for (const [w, h] of [
    [1280, 720],
    [1440, 1080],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(100);
    const box = (await page.locator('.stage').boundingBox())!;
    expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.01);
    expect(Math.min(w - box.width, h - box.height)).toBeLessThan(2);
  }
  await page.setViewportSize({ width: 600, height: 1000 });
  await expect(page.locator('.rotate-hint')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/14-portrait.png` });
});
