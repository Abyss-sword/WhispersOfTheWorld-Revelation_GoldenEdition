import { test, expect, type Page } from '@playwright/test';
import { SHOTS, watchErrors, enterAsNewPlayer, jumpTo } from './helpers';

async function openFirstTrial(page: Page, tutorial = false) {
  await enterAsNewPlayer(page);
  await jumpTo(page, 'chapter_0_scene_1_0', 'test_game1');
  await expect(page.locator('.battle-layer')).toBeVisible({ timeout: 20_000 });
  // 节点台词作为开场对白显示，点击关闭后进入选牌
  const intro = page.locator('.battle-line');
  await expect(intro).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/20-battle-intro.png` });
  await intro.click();
  if (tutorial) return;
  await page.getByRole('button', { name: 'Skip tutorial and build a deck', exact: true }).click();
  await expect(page.locator('#confirm-deck')).toBeVisible();
}

test('battle: pick a deck and reach the board', async ({ page }) => {
  const errors = watchErrors(page);
  await openFirstTrial(page);
  const confirm = page.locator('#confirm-deck');
  for (let i = 0; i < 40 && (await confirm.isDisabled()); i++) {
    const more = page.locator('.card-item .increase-btn:not([disabled])').first();
    if (!(await more.count())) break;
    await more.click();
  }
  await page.screenshot({ path: `${SHOTS}/21-deck.png` });
  await confirm.click();
  await expect(page.locator('#end-turn-button')).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/22-board.png` });
  expect(errors).toEqual([]);
});

test('battle entry: return from deck selection and save without applying a defeat', async ({ page }) => {
  const errors = watchErrors(page);
  // 正常启动会把存档放进 IndexedDB，配额错误只发生在本地存储后端。这局关掉 IndexedDB，才能走失败分支。
  await page.addInitScript(() => {
    IDBFactory.prototype.open = function () {
      throw new DOMException('disabled', 'InvalidStateError');
    };
  });
  await openFirstTrial(page);
  await page.locator('#cancel-selection').click();
  const modal = page.locator('.battle-pause');
  await expect(modal.getByRole('heading', { name: 'Battle entry', exact: true })).toBeVisible();
  await expect(page.locator('.battle-result')).toHaveCount(0);
  await expect(page.locator('#confirm-deck')).toBeHidden();
  await modal.getByRole('button', { name: 'Back to deck selection' }).click();
  await page.locator('#confirm-deck').click();
  await page.locator('#player-hand [data-card-name="拳击"]').first().click();
  await expect(page.locator('#opponent-info')).toContainText('9/10');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await modal.getByRole('button', { name: 'Save and return to title' }).click();
  await expect(modal).toContainText('Current turns');

  // 第一次保存时拦截存档文档并抛出配额错误，确认战斗停在原地；放开后第二次才能离开。
  await page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    let armed = true;
    Storage.prototype.setItem = function (key: string, value: string) {
      const name = String(key);
      if (armed && /^wotw:p:.+:saves?($|:)/.test(name)) {
        throw new DOMException('Full', 'QuotaExceededError');
      }
      return orig.call(this, key, value);
    };
    (window as unknown as { __freeQuota?: () => void }).__freeQuota = () => {
      armed = false;
      Storage.prototype.setItem = orig;
    };
  });
  await modal.getByRole('button', { name: 'Save and exit' }).click();
  await expect(modal.getByRole('alert')).toContainText('still paused');
  await expect(page.locator('#opponent-info')).toContainText('9/10');
  await page.evaluate(() => (window as unknown as { __freeQuota?: () => void }).__freeQuota?.());
  await modal.getByRole('button', { name: 'Save and exit' }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('.battle-line').click();
  await page.locator('#confirm-deck').click();
  await expect(page.locator('#opponent-info')).toContainText('10/10');
  await expect(page.locator('.battle-result')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('pause freezes a card in flight and enemy turns, then allows a fresh attempt or explicit surrender', async ({ page }) => {
  const errors = watchErrors(page);
  await openFirstTrial(page);
  await page.locator('#confirm-deck').click();
  const hand = page.locator('#player-hand');
  await expect(hand).toHaveClass(/open/);
  await hand.locator('[data-card-name="拳击"]').first().press('Enter');
  await page.keyboard.press('Escape');
  const modal = page.locator('.battle-pause');
  await expect(modal.getByRole('heading', { name: 'Battle paused' })).toBeVisible();
  const flying = page.locator('.battle-host .playing');
  const animationTime = () => flying.evaluate((card) => Number(card.getAnimations()[0]?.currentTime));
  await expect(flying).toHaveCount(1);
  const position = await animationTime();
  expect(Number.isFinite(position)).toBe(true);
  await page.waitForTimeout(850);
  expect(await animationTime()).toBe(position);
  await expect(page.locator('#opponent-info')).toContainText('10/10');
  await modal.getByRole('button', { name: 'Resume battle' }).click();
  await expect(page.locator('#opponent-info')).toContainText('9/10');

  const endTurn = page.locator('#end-turn-button');
  await endTurn.click();
  await page.keyboard.press('Escape');
  const status = page.locator('#player-info');
  const hpAndAp = await status.innerText();
  await modal.getByRole('button', { name: 'Battle rules' }).click();
  await expect(modal).toContainText('AP pays card costs');
  await page.keyboard.press('Escape');
  await modal.getByRole('button', { name: 'Settings', exact: true }).click();
  const assist = modal.getByRole('switch', { name: 'Battle assist', exact: true });
  await assist.press('Space');
  await expect(assist).toBeChecked();
  await page.waitForTimeout(1300);
  await expect(endTurn).toBeDisabled();
  await expect(status).toHaveText(hpAndAp);
  await page.keyboard.press('Escape');
  await page.screenshot({ path: `${SHOTS}/23-battle-paused.png`, animations: 'disabled' });
  await modal.getByRole('button', { name: 'Resume battle' }).click();
  await expect(endTurn).toBeEnabled({ timeout: 10_000 });
  await expect(page.locator('.assist-badge')).toHaveCount(0);

  await page.keyboard.press('Escape');
  await modal.getByRole('button', { name: 'Restart battle' }).click();
  await modal.getByRole('button', { name: 'Confirm restart' }).click();
  await expect(status).toContainText('23/23');
  await expect(page.locator('#opponent-info')).toContainText('10/10');
  await expect(page.locator('.assist-badge')).toBeVisible();
  await page.keyboard.press('Escape');
  await modal.getByRole('button', { name: 'Surrender', exact: true }).click();
  await modal.getByRole('button', { name: 'Confirm surrender' }).click();
  const result = page.locator('.battle-result.lose');
  await expect(result).toContainText('apply the defeat to the story');
  await result.getByRole('button', { name: 'Back to battle entry' }).click();
  await expect(modal.getByRole('heading', { name: 'Battle entry', exact: true })).toBeVisible();
  await modal.getByRole('button', { name: 'Back to deck selection' }).click();
  await expect(page.locator('#confirm-deck')).toBeVisible();
  await expect(page.locator('.battle-result')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await modal.getByRole('button', { name: 'Surrender', exact: true }).click();
  await modal.getByRole('button', { name: 'Confirm surrender' }).click();
  await result.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.line-text')).toContainText('基础考验还未通过');
  expect(errors).toEqual([]);
});

test('first battle teaches attacks, action costs and a complete turn before free deck building', async ({ page }) => {
  const errors = watchErrors(page);
  await openFirstTrial(page, true);
  const guide = page.locator('.battle-guide');
  await expect(guide).toBeVisible();
  await expect(page.locator('#confirm-deck')).toHaveCount(0);
  const hand = page.locator('#player-hand');
  await expect(hand).toHaveClass(/open/);
  await expect(hand.locator('[data-card-name="拳击"]').first()).toBeVisible();
  await hand.locator('[data-card-name="拳击"]').first().focus();
  await page.keyboard.press('Enter');
  await expect(guide).toContainText('②');
  await expect(page.locator('.battle-log')).toContainText('攻击');
  await hand.locator('[data-card-name="闪避"]').first().click();
  await expect(guide).toContainText('③');
  await page.locator('#end-turn-button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Finish tutorial', exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Finish tutorial', exact: true }).click();
  await expect(guide).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/24-tutorial-complete.png` });
  expect(errors).toEqual([]);
});

test('defeat can retry with assistance before committing a story outcome', async ({ page }) => {
  const errors = watchErrors(page);
  await openFirstTrial(page);
  await page.locator('#confirm-deck').click();
  await page.getByRole('button', { name: 'Declare defeat', exact: true }).click();
  await page.getByRole('button', { name: 'Enable assist and retry', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.battle-result')).toHaveCount(0);
  await expect(page.locator('#confirm-deck')).toHaveCount(0);
  await expect(page.locator('#player-info')).toContainText('23/23');
  await expect(page.locator('.assist-badge')).toBeVisible();
  expect(errors).toEqual([]);
});
