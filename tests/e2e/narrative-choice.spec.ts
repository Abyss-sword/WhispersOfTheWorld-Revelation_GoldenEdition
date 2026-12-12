import { test, expect, type Page } from '@playwright/test';
import { enterAsNewPlayer, jumpTo, watchErrors, SHOTS } from './helpers';

async function chooseResolve(page: Page, guard: boolean, capture = true) {
  await enterAsNewPlayer(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('slider', { name: 'Text speed', exact: true }).focus();
  await page.keyboard.press('End'); // Public setting: instant text, so all story lines can be read and advanced.
  await page.keyboard.press('Escape');
  await jumpTo(page, 'chapter_0_scene_3_0', 'mountain_217_2_3');
  await expect(page.locator('.choices')).toContainText('防御反击');
  await expect(page.locator('.choices')).toContainText('以伤换攻');
  await page.locator('.choices').getByRole('button', { name: guard ? /先去保护光泠/ : /先去夺取泪滴/ }).click();
  const battle = page.locator('.battle-layer');
  for (let i = 0; i < 40 && !(await battle.count()); i++) {
    // 最后一句推进后战斗层会直接出现，这一拍没有继续提示。
    await expect(page.locator('.next-indicator').or(battle)).toBeVisible();
    if (await battle.count()) break;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(80);
  }
  await expect(page.locator('.battle-line')).toBeVisible();
  await page.locator('.battle-line').click();
  const id = guard ? 'shared_guard' : 'seize_momentum';
  const earned = page.locator(`.story-earned[data-card-id="${id}"]`);
  await expect(earned).toContainText('Earned through your choice');
  await expect(earned.locator('.selected-count')).toHaveText('1');
  if (capture) await page.screenshot({ path: `${SHOTS}/30-${id}-deck.png` });
  await page.locator('#confirm-deck').click();
  await expect(page.locator('.battle-choice-context')).toContainText(guard ? '并肩守护' : '孤注锋芒');
  const name = guard ? '并肩守护' : '孤注锋芒';
  await expect(page.locator(`#player-hand [data-card-name="${name}"]`)).toBeVisible();
  if (capture) await page.screenshot({ path: `${SHOTS}/31-${id}-opening.png` });
  return name;
}

async function winWithRecommendedDeck(page: Page, path: 'protect' | 'seize') {
  const result = page.locator('.battle-result');
  const hand = page.locator('#player-hand');
  const endTurn = page.locator('#end-turn-button');
  for (let action = 0; action < 300 && !(await result.count()); action++) {
    // Let the actual enemy AI finish its turn and card animations before the next input.
    if (await endTurn.isDisabled()) { await page.waitForTimeout(180); continue; }
    let played = false;
    for (const name of ['连击', '并肩守护', '孤注锋芒', '勾拳', '拳击', '闪避', '招架']) {
      const card = hand.locator(`[data-card-name="${name}"][data-playable="true"]`).first();
      if (await card.count()) {
        const instance = await card.getAttribute('data-card-id');
        await card.click();
        await expect(hand.locator(`[data-card-id="${instance}"]`)).toHaveCount(0);
        played = true;
        break;
      }
    }
    if (!played) await endTurn.click();
    await page.waitForTimeout(180);
  }
  await expect(result).toHaveClass(/win/);
  await page.screenshot({ path: `${SHOTS}/33-${path}-normal-victory.png` });
}

test('protecting Guangling grants an opening counter and a response when it is used', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  const name = await chooseResolve(page, true);
  await page.locator(`#player-hand [data-card-name="${name}"]`).click();
  await expect(page.locator('.battle-line')).toContainText('接住了');
  await expect(page.locator('#player-info')).toContainText('25/25');
  await expect(page.locator('#opponent-info')).toContainText('22/24');
  await page.locator('.battle-line').click();
  await winWithRecommendedDeck(page, 'protect');
  await page.locator('.battle-result').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.line-text')).toContainText('你刚才留给我的位置，我记住了');
  expect(errors).toEqual([]);
});

test('seizing the tear visibly pays life, and defeat allows a fresh decision', async ({ page }) => {
  const errors = watchErrors(page);
  const name = await chooseResolve(page, false);
  await page.locator(`#player-hand [data-card-name="${name}"]`).click();
  await expect(page.locator('.battle-line')).toContainText('也看着自己的伤势');
  await expect(page.locator('#player-info')).toContainText('23/25');
  await expect(page.locator('#opponent-info')).toContainText('18/24');
  await page.locator('.battle-line').click();
  await page.locator('.battle-log summary').click();
  await expect(page.locator('.battle-log')).toContainText('生命 25 → 23');
  await page.screenshot({ path: `${SHOTS}/32-seize-cost.png` });
  await page.getByRole('button', { name: 'Declare defeat', exact: true }).click();
  await page.locator('.battle-result').getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('.choices').getByRole('button', { name: /返回刚才的分歧/ }).click();
  await expect(page.locator('.next-indicator')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.choices')).toContainText('先去保护光泠');
  expect(errors).toEqual([]);
});

test('the seize route can win normally with the recommended deck and assistance off', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await chooseResolve(page, false, false);
  await page.locator('#player-hand [data-card-name="孤注锋芒"]').click();
  await expect(page.locator('.battle-line')).toBeVisible();
  await page.locator('.battle-line').click();
  await winWithRecommendedDeck(page, 'seize');
  await expect(page.locator('.assist-badge')).toHaveCount(0);
  await page.locator('.battle-result').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.line-text')).toContainText('疼痛仍在');
  expect(errors).toEqual([]);
});
