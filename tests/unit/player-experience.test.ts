import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fitDeck, recommendedDeck, deckSize, assistedConfig } from '../../src/minigames/card_game/experience';
import { readExperience, updateExperience } from '../../src/engine/player-experience';
import { CardService } from '../../src/minigames/card_game/services/CardService';
import type { Player } from '../../src/minigames/card_game/models/Player';
import { DeckSelection } from '../../src/minigames/card_game/DeckSelection';
import { PlayerService } from '../../src/minigames/card_game/services/PlayerService';
import { CARD_TEMPLATES } from '../../src/minigames/card_game/data/CardData';
import { MemoryBackend, setKVBackend } from '../../src/engine/storage/kv';

const inventory = { punch: 3, dodge: 3, parry: 3, hook: 3, combo: 3 };
beforeEach(() => { setKVBackend(new MemoryBackend()); vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); CardService.onDamage = null; document.body.innerHTML = ''; });

describe('deck preparation', () => {
  it('recommends a legal starter deck without modifying the inventory', () => {
    const available = { ...inventory };
    const deck = recommendedDeck(available, 7, 10);
    expect(deckSize(deck)).toBe(7);
    expect(deck.punch).toBe(3);
    expect(deck.dodge).toBe(2);
    expect(available).toEqual(inventory);
  });
  it('clamps a recalled deck to the current route inventory and limit', () => {
    expect(fitDeck({ punch: 2, dodge: 1 }, { punch: 9, dodge: 3, reapers_whisper: 4, unknown: 2 }, 3)).toEqual({ punch: 2, dodge: 1 });
    expect(fitDeck(inventory, { punch: -2, dodge: 1.5, hook: 2 }, 1)).toEqual({ hook: 1 });
  });
  it('does not invent cards when a route inventory is insufficient', () => {
    expect(recommendedDeck({ punch: 2 }, 7, 10)).toEqual({ punch: 2 });
  });
  it('keeps tutorial completion and deck preferences separate for each profile', () => {
    updateExperience('one', { lastDeck: { punch: 3 }, tutorialComplete: true });
    expect(readExperience('one')).toEqual({ lastDeck: { punch: 3 }, tutorialComplete: true });
    expect(readExperience('two')).toEqual({ lastDeck: {}, tutorialComplete: false });
  });
  it('starts with a recommendation, remembers a legal deck and refreshes all add buttons at the limit', () => {
    const host = document.createElement('div'); document.body.append(host);
    const done = vi.fn();
    new DeckSelection(host, done, 7, 7, inventory);
    expect(host.querySelector('#selected-count')?.textContent).toBe('7');
    expect(host.querySelectorAll('.increase-btn:not([disabled])')).toHaveLength(0);
    (host.querySelector('[data-card-id="punch"] .decrease-btn') as HTMLButtonElement).click();
    expect(host.querySelectorAll('.increase-btn:not([disabled])').length).toBeGreaterThan(1);
    (host.querySelector('#recommend-deck') as HTMLButtonElement).click();
    (host.querySelector('#confirm-deck') as HTMLButtonElement).click();
    expect(done).toHaveBeenCalledWith(recommendedDeck(inventory, 7, 7));
  });
  it('assistance evaluates dynamic HP once and does not mutate battle definitions', () => {
    const hp = vi.fn(() => 15);
    const config = { player: { hp, maxHp: 20, actionPoints: 1 }, opponent: { hp: 10 } };
    const assisted = assistedConfig(config, true);
    expect(assisted.player).toMatchObject({ hp: 25, maxHp: 30, actionPoints: 2 });
    expect(hp).toHaveBeenCalledTimes(1);
    expect(config.player.actionPoints).toBe(1);
    expect(assistedConfig(config, false)).toBe(config);
  });
  it.each(['shared_guard', 'seize_momentum'])('includes the new %s technique over an old legal deck, while keeping it removable', (id) => {
    const host = document.createElement('div'); document.body.append(host);
    const previous = recommendedDeck(inventory, 7, 10);
    new DeckSelection(host, vi.fn(), 7, 10, { ...inventory, [id]: 1 }, previous, [id]);
    const card = () => host.querySelector(`[data-card-id="${id}"]`)!;
    expect(card().classList.contains('story-earned')).toBe(true);
    expect(card().querySelector('.selected-count')?.textContent).toBe('1');
    (card().querySelector('.decrease-btn') as HTMLButtonElement).click();
    expect(card().querySelector('.selected-count')?.textContent).toBe('0');
    (host.querySelector('#previous-deck') as HTMLButtonElement).click();
    expect(card().querySelector('.selected-count')?.textContent).toBe('0');
    (host.querySelector('#recommend-deck') as HTMLButtonElement).click();
    expect(card().querySelector('.selected-count')?.textContent).toBe('1');
  });
});

const player = (): Player => ({ id: 'player', name: '玩家', hp: 15, maxHp: 15, actionPoints: 1, maxActionPoints: 1, deck: [], hand: [], discardPile: [], buffs: [{ id: 'defence', duration: 2 }, { id: 'true_defence', duration: 1 }] });
describe('combat feedback uses actual resolved damage', () => {
  it('reports shield absorption and life change', () => {
    const p = player(); const log = vi.fn(); CardService.onDamage = log;
    CardService.applyDamage(p, 5);
    expect(p.hp).toBe(13);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('15 / 2 / 1 → 13 / 0 / 0'));
  });
  it('reports true damage bypassing shields', () => {
    const p = player(); CardService.applyDamage(p, 5, true);
    expect(p.hp).toBe(10);
    expect(CardService.getPlayerDefense(p)).toBe(2);
    expect(CardService.getPlayerTrueDefense(p)).toBe(1);
  });
  it('does not reveal hidden values in the combat log during fog', () => {
    const p = player(); p.buffs.push({ id: 'fog', duration: -1 });
    const log = vi.fn(); CardService.onDamage = log;
    CardService.applyDamage(p, 1);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('? → ?'));
  });
  it('shared guard blocks and counters without paying life', () => {
    const p = player(); const enemy = player(); enemy.buffs = [];
    CardService.executeCardEffects(p, CARD_TEMPLATES.shared_guard, enemy, vi.fn());
    expect(p.hp).toBe(15);
    expect(CardService.getPlayerDefense(p)).toBe(6);
    expect(enemy.hp).toBe(13);
  });
  it('seize momentum pays life through shields before its attack and logs the cost', () => {
    const p = player(); const enemy = player(); enemy.buffs = [];
    const log = vi.fn(); CardService.onDamage = log;
    CardService.executeCardEffects(p, CARD_TEMPLATES.seize_momentum, enemy, vi.fn());
    expect(p.hp).toBe(13);
    expect(CardService.getPlayerDefense(p)).toBe(2);
    expect(CardService.getPlayerTrueDefense(p)).toBe(1);
    expect(enemy.hp).toBe(9);
    expect(log.mock.calls[0][0]).toContain('2 真攻 · 生命 15 → 13');
  });
  it('keeps direct true-attack feedback hidden under fog', () => {
    const p = player(); p.buffs.push({ id: 'fog', duration: -1 });
    const log = vi.fn(); CardService.onDamage = log;
    CardService.executeCardEffects(p, CARD_TEMPLATES.seize_momentum, player(), vi.fn());
    expect(log.mock.calls[0][0]).toContain('生命 ? → ?');
  });
});

describe('an earned technique can be tried immediately', () => {
  it.each(['shared_guard', 'seize_momentum'])('draws a selected %s from the actual deck before random cards', (id) => {
    const p = player();
    p.deck = [CARD_TEMPLATES.punch, CARD_TEMPLATES.dodge, CARD_TEMPLATES.parry, CARD_TEMPLATES[id]];
    PlayerService.drawOpeningCards(p, 3, [id, id]);
    expect(p.hand[0].id).toBe(id);
    expect(p.hand.filter((card) => card.id === id)).toHaveLength(1);
    expect(p.hand.length + p.deck.length).toBe(4);
  });
  it('respects removal from the selected deck and the seven-card hand limit', () => {
    const p = player();
    p.hand = Array.from({ length: 6 }, () => CARD_TEMPLATES.punch);
    p.deck = [CARD_TEMPLATES.shared_guard, CARD_TEMPLATES.dodge];
    PlayerService.drawOpeningCards(p, 3, ['seize_momentum', 'shared_guard']);
    expect(p.hand).toHaveLength(7);
    expect(p.hand[6].id).toBe('shared_guard');
    expect(p.hand.some((card) => card.id === 'seize_momentum')).toBe(false);
    expect(p.deck).toEqual([CARD_TEMPLATES.dodge]);
  });
});
