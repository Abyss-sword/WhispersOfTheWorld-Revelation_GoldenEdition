import { CardManager } from './CardManager';
import { CARD_TEMPLATES } from './data/CardData';
import { deckSize, fitDeck, recommendedDeck, cardHelp, escapeHtml } from './experience';
import { tr } from '../../app/i18n';

export class DeckSelection {
  private available: Record<string, number>;
  private selected: Record<string, number>;

  constructor(
    private container: HTMLElement,
    private onComplete: (deck: Record<string, number>) => void,
    private min = 5,
    private max = 10,
    available?: Record<string, number>,
    private previous: Record<string, number> = {},
    private featured: string[] = [],
    private onBack?: () => void,
  ) {
    this.available = available ?? CardManager.getInstance().getPlayerDeck();
    const recalled = fitDeck(this.available, previous, max);
    const missingFeatured = featured.some((id) => this.available[id] > 0 && !recalled[id]);
    this.selected = deckSize(recalled) >= min && !missingFeatured ? recalled : recommendedDeck(this.available, min, max);
    this.render();
    container.onclick = (e) => this.click(e);
  }

  private render(): void {
    const n = deckSize(this.selected);
    const total = deckSize(fitDeck(this.available, this.available, 9999));
    this.container.innerHTML = `
      <section id="deck-selection" class="deck-builder">
        <header><h1>${tr('选择你的卡组', 'Build your deck')}</h1>
          <p>${tr('推荐卡组已准备好，也可以按你的想法调整。', 'A recommended deck is ready. You can adjust it before battle.')}</p>
          ${this.featured.some((id) => this.available[id] > 0) ? `<p class="deck-story-note">${escapeHtml(tr('本场推荐包含选择获得的招式；编入卡组后，开局优先抽取。你也可以自由移除。', 'This recommendation includes your story-earned technique. Include it to draw it first, or remove it freely.'))}</p>` : ''}
          <p class="deck-count" aria-live="polite">${tr('已选择', 'Selected')}: <strong id="selected-count">${n}</strong> / ${this.max} · ${tr('最少需要', 'Minimum')}: ${this.min}</p>
          <div class="deck-builder-tools">
            <button id="recommend-deck" class="btn">${tr('套用推荐', 'Use recommended deck')}</button>
            <button id="previous-deck" class="btn" ${!deckSize(fitDeck(this.available, this.previous, this.max)) ? 'disabled' : ''}>${tr('上次卡组', 'Previous deck')}</button>
            <button id="clear-deck" class="btn ghost">${tr('清空', 'Clear')}</button>
          </div>
        </header>
        <div id="available-cards"><div id="cards-container">
          ${Object.entries(this.available).filter(([id, count]) => count > 0 && CARD_TEMPLATES[id]).map(([id, count]) => {
            const card = CARD_TEMPLATES[id];
            const selected = this.selected[id] ?? 0;
            return `<article class="card-item ${this.featured.includes(id) ? 'story-earned' : ''}" data-card-id="${id}">
              <div class="deck-card-face"><span class="card-cost">${tr('行动', 'AP')} ${card.cost?.action ?? 0}</span>
                ${this.featured.includes(id) ? `<span class="card-origin">${tr('由你的选择获得', 'Earned through your choice')}</span>` : ''}
                <h2>${escapeHtml(card.name)}</h2><p>${escapeHtml(card.description)}</p>
                ${card.useOnce ? `<span class="card-once">${tr('一次性', 'Once per battle')}</span>` : ''}
                ${cardHelp(card) ? `<details><summary>${tr('关键词说明', 'Keywords')}</summary><p>${escapeHtml(cardHelp(card))}</p></details>` : ''}
              </div>
              <p>${tr('拥有', 'Owned')} ${count} · ${tr('已选', 'Selected')} <span class="selected-count">${selected}</span></p>
              <div class="deck-card-controls">
                <button class="decrease-btn btn" aria-label="${escapeHtml(tr('移除', 'Remove') + ' ' + card.name)}" ${selected === 0 ? 'disabled' : ''}>−</button>
                <button class="increase-btn btn" aria-label="${escapeHtml(tr('添加', 'Add') + ' ' + card.name)}" ${selected >= count || n >= this.max ? 'disabled' : ''}>+</button>
              </div>
            </article>`;
          }).join('')}
        </div></div>
        <footer>
          <p class="deck-validity" role="status">${total < this.min ? tr('可用卡牌不足，请从已有存档或路线检查点恢复完整背包。', 'Not enough cards. Load a save or a route checkpoint with your inventory.') : n < this.min ? tr(`还需选择 ${this.min - n} 张牌`, `Choose ${this.min - n} more cards`) : tr('卡组已就绪', 'Deck ready')}</p>
          <button id="confirm-deck" class="btn primary" ${n < this.min || n > this.max ? 'disabled' : ''}>${tr('确认卡组', 'Confirm deck')}</button>
          ${this.onBack ? `<button id="cancel-selection" class="btn">${tr('返回战前', 'Back to battle entry')}</button>` : ''}
        </footer>
      </section>`;
  }

  private click(e: MouseEvent): void {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;
    const id = button.closest<HTMLElement>('[data-card-id]')?.dataset.cardId;
    if (id && button.classList.contains('increase-btn')) this.selected[id] = (this.selected[id] ?? 0) + 1;
    else if (id && button.classList.contains('decrease-btn')) {
      this.selected[id]--;
      if (!this.selected[id]) delete this.selected[id];
    } else if (button.id === 'recommend-deck') this.selected = recommendedDeck(this.available, this.min, this.max);
    else if (button.id === 'previous-deck') this.selected = fitDeck(this.available, this.previous, this.max);
    else if (button.id === 'clear-deck') this.selected = {};
    else if (button.id === 'confirm-deck') { this.onComplete({ ...this.selected }); return; }
    else if (button.id === 'cancel-selection') {
      this.onBack?.();
      return;
    } else return;
    const scroll = this.container.querySelector('#available-cards')?.scrollTop ?? 0;
    const focusId = button.id;
    const action = button.classList.contains('increase-btn') ? 'increase-btn' : 'decrease-btn';
    this.render();
    const scroller = this.container.querySelector('#available-cards');
    if (scroller) scroller.scrollTop = scroll;
    const focus = id ? this.container.querySelector<HTMLButtonElement>(`[data-card-id="${id}"] .${action}`) : this.container.querySelector<HTMLButtonElement>(`#${focusId}`);
    focus?.focus();
  }
}
