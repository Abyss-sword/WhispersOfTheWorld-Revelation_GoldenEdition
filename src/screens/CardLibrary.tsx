import { useState } from 'preact/hooks';
import { t } from '../app/i18n';
import { navigate } from '../app/router';
import { profileStore } from '../engine/profiles';
import { settings } from '../engine/settings';
import { bgUrl } from '../engine/assets';
import { CARD_UNLOCK_RULES } from '../data/cardUnlocks';
import { CARD_TEMPLATES } from '../minigames/card_game/data/CardData';
import type { Card } from '../minigames/card_game/models/Card';
import { Screen, Segmented } from '../ui/kit';

type Kind = 'attack' | 'defense' | 'special';
type Filter = 'all' | Kind;

const ATTACK = new Set(['do_attack', 'do_true_attack']);
const DEFENSE = new Set(['do_defence', 'do_true_defence', 'do_defence_add_to_true_defence', 'do_defence_switch']);

/** 卡牌数据里没有填 type，按效果归类：含攻击即攻击牌，其次防御，其余为特殊 */
export function cardKind(c: Card): Kind {
  if (c.type) return c.type as Kind;
  if (c.effect.some((e) => ATTACK.has(e.id))) return 'attack';
  if (c.effect.some((e) => DEFENSE.has(e.id))) return 'defense';
  return 'special';
}

/** 图鉴只收录有解锁途径的卡牌（敌方专属卡不在其列），顺序同解锁规则 */
const LIBRARY: Card[] = [...new Set(CARD_UNLOCK_RULES.map((r) => r.cardId))].map((id) => CARD_TEMPLATES[id]).filter((c): c is Card => !!c);

function cost(c: Card): string {
  const parts: string[] = [];
  if (c.cost?.action) parts.push(t('cards.action', { n: c.cost.action }));
  if (c.cost?.health) parts.push(t('cards.health', { n: c.cost.health }));
  return parts.length ? parts.join(' · ') : t('cards.free');
}

function CardTile({ card, unlocked }: { card: Card; unlocked: boolean }) {
  const kind = cardKind(card);
  if (!unlocked) {
    return (
      <li class="card-tile locked" tabIndex={0} aria-label={t('common.locked')}>
        <div class="card-name">{t('common.unknown')}</div>
        <p class="card-desc">{t('cards.lockedHint')}</p>
      </li>
    );
  }
  return (
    <li class={`card-tile ${kind}`} tabIndex={0}>
      <div class="card-top">
        <span class="card-kind">{t(`cards.${kind}`)}</span>
        {card.useOnce && <span class="card-once">{t('cards.useOnce')}</span>}
      </div>
      <div class="card-name">{card.name}</div>
      <p class="card-desc">{card.description}</p>
      <div class="card-cost">
        {t('cards.cost')}：{cost(card)}
      </div>
    </li>
  );
}

export function CardLibrary() {
  const store = profileStore();
  void store?.revision.value;
  const unlocked = settings.value.debug ? new Set(LIBRARY.map((c) => c.id)) : (store?.unlockedCards() ?? new Set<string>());
  const [filter, setFilter] = useState<Filter>('all');
  const list = LIBRARY.filter((c) => filter === 'all' || cardKind(c) === filter);
  const n = LIBRARY.filter((c) => unlocked.has(c.id)).length;

  return (
    <Screen title={t('cards.title')} onBack={() => navigate('title')} bg={bgUrl('sc1.1/1-1-1.webp')} class="cards-screen">
      <div class="row between wrap">
        <p class="progress-line">
          {t('cards.progress', { n, total: LIBRARY.length })}
          <progress max={LIBRARY.length} value={n} />
        </p>
        <Segmented<Filter>
          label=""
          value={filter}
          onChange={setFilter}
          options={(['all', 'attack', 'defense', 'special'] as const).map((v) => ({ value: v, label: t(`cards.${v}`) }))}
        />
      </div>
      <ul class="card-grid">
        {list.map((c) => (
          <CardTile key={c.id} card={c} unlocked={unlocked.has(c.id)} />
        ))}
      </ul>
    </Screen>
  );
}
