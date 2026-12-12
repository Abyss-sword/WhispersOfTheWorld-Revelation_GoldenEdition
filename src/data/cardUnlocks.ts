/**
 * 卡牌图鉴解锁规则：玩家（任意一次游玩中）经过指定节点后，该卡牌在图鉴中可见。
 * node 写节点 id（Ink 中的 #id 或迁移前的 #alias）；scene 表示进入该场景即解锁。
 * 解锁是玩家档案级的，与具体存档无关。
 */
export interface CardUnlockRule {
  cardId: string;
  node?: string;
  scene?: string;
}

const at = (node: string, ...cardIds: string[]): CardUnlockRule[] => cardIds.map((cardId) => ({ cardId, node }));

export const CARD_UNLOCK_RULES: readonly CardUnlockRule[] = [
  ...at('resolve_shared_guard', 'shared_guard'),
  ...at('resolve_seize_momentum', 'seize_momentum'),
  ...at('node1', 'punch', 'dodge', 'parry', 'hook', 'combo', 'shadow_card'),
  ...at('mysterious_person_10', 'enlightenment'),
  ...at('node70', 'holy_shield', 'holiness', 'darkness_initial'),
  ...at('darkblade_8', 'darkness', 'darkness_enhanced'),
  ...at('lightling_13_1', 'strange_stone', 'pebble', 'little_stone', 'bedrock', 'large_rock', 'red_stone', 'diamond', 'crushed_stone'),
  // 旧规则写的是不存在的节点 mountain_1，按原意改为进入山林场景即解锁
  { cardId: 'meteorite', scene: 'chapter_0_scene_3_0' },
  { cardId: 'reapers_whisper', scene: 'chapter_0_scene_3_0' },
  ...at('mountain_131_2_2', 'reapers_groan'),
  // 旧规则「终章下标 ≥10 的节点」，即开场线性段的 spirit_camel_8
  { cardId: 'end_tears', node: 'spirit_camel_8' },
  ...at('mountain_242_2_3_2_1', 'end_tears', 'darkness_shadow_form'),
  ...at('darkblade_56_2',
    'full_battery_bomb', 'nano_armor', 'swap_robot', 'mechanical_shield', 'mechanical_defense', 'worn_gear',
    'mechanical_sentry', 'mechanical_factory', 'mechanical_bomb', 'brand_new_gear', 'unexpired_oil',
    'mechanical_guard', 'mechanical_crushed_stone', 'mechanical_meteorite'),
  ...at('altar_42',
    'witchs_gift', 'wise_hat', 'useless_potion', 'eerie_candlelight', 'ill_fitting_robe', 'faded_page',
    'boring_staff', 'annoying_clock', 'well_fitting_robe', 'brand_new_page', 'normal_candlelight',
    'interesting_staff', 'wonderful_potion', 'intelligence_reducing_hat', 'lovable_clock'),
  ...at('mountain_150_2_2_2', 'ghostly_figures'),
  // 旧规则写的是不存在的节点 mountain_150_2_2_2_2，改为紧随其后的黑雾节点
  ...at('mountain_150_2_2_2_1',
    'darkness_final', 'mountain_ghoul', 'forest_ghoul', 'drowned_ghoul', 'hungry_ghoul', 'lonely_ghoul',
    'stingy_ghoul', 'ghostly_figures', 'yin_spirit', 'yang_spirit', 'curse', 'devour', 'will_o_wisp'),
  ...at('mountain_241_2_3_2_1', 'darkness_erosive_heart'),
  ...at('mountain_242_2_3_2_2', 'darkness_shattered_erosive', 'darkness_erosive_weakened', 'shattered_erosive_blade'),
  ...at('wake_15', 'tear_of_no_trace'),
];

/** 根据已经过的节点与场景计算图鉴中已解锁的卡牌 */
export function unlockedCards(visitedNodes: ReadonlySet<string>, visitedScenes: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  for (const r of CARD_UNLOCK_RULES) {
    if ((r.node && visitedNodes.has(r.node)) || (r.scene && visitedScenes.has(r.scene))) out.add(r.cardId);
  }
  return out;
}
