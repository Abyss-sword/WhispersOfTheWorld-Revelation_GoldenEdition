/** 无尽模式的一层敌人。层数从 1 开始，没有上限。 */

export const ENDLESS_ACHIEVEMENT_LAYERS = 3;

export interface EndlessFoe {
  name: string;
  hp: number;
  maxHp: number;
  actionPoints: number;
  drawCount: number;
  initialDrawCount: number;
  deck: Record<string, number>;
}

const BANDS: { from: number; cards: Record<string, number> }[] = [
  { from: 1, cards: { pebble: 3, little_stone: 3, strange_stone: 2, crushed_stone: 2 } },
  { from: 3, cards: { bedrock: 2, large_rock: 2, punch: 2 } },
  { from: 5, cards: { red_stone: 2, diamond: 2, ghast_lunge: 3, dodge: 2 } },
  { from: 7, cards: { meteorite: 2, ghast_breath: 2, ghast_shroud: 2, mechanical_arm_swing: 2 } },
  { from: 9, cards: { reapers_groan: 2, forest_ghoul: 2, yang_spirit: 1, mechanical_bomb: 2 } },
  { from: 12, cards: { reapers_whisper: 2, hungry_ghoul: 2, devour: 2 } },
];

export function endlessFoe(layer: number): EndlessFoe {
  const step = Math.max(1, layer);
  const hp = Math.round(14 * 1.2 ** (step - 1));
  const deck: Record<string, number> = {};
  for (const band of BANDS) if (step >= band.from) Object.assign(deck, band.cards);
  return {
    name: `第${step}层`,
    hp,
    maxHp: hp,
    actionPoints: Math.min(2 + Math.floor((step - 1) / 2), 8),
    drawCount: Math.min(1 + Math.floor((step - 1) / 3), 3),
    initialDrawCount: Math.min(4, 3 + Math.floor(step / 8)),
    deck,
  };
}
