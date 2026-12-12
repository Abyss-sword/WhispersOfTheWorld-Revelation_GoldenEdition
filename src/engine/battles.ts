import { CARD_TEMPLATES } from '../minigames/card_game/data/CardData';
import type { CardGameConfig, CardGameEventData } from '../minigames/types';
import type { MiniGameEvent } from '../minigames/MiniGame';

export { CARD_TEMPLATES };

/** 剧本 #game:<key> 对应的战斗配置；结束后的分支写在 Ink 里 */
export interface BattleSpec {
  game: 'card_game';
  config: CardGameConfig;
  events?: MiniGameEvent<CardGameEventData>[];
  /** 战斗开始前执行（设置特殊标志等），结束后由 resetBattleFlags 复位 */
  setup?: () => void;
}

/** 战斗规则里的特殊开关；每场战斗结束后复位 */
export const battleFlags = {
  /** 灾厄之主最终战：第三阶段不发放终焉之泪/影子 */
  disasterLordFinal: false,
};

export function resetBattleFlags(): void {
  battleFlags.disasterLordFinal = false;
}

let inventorySource: () => Record<string, number> = () => ({});

/** 由宿主绑定到当前游戏会话的背包 */
export function bindBattleInventory(fn: () => Record<string, number>): void {
  inventorySource = fn;
}

/** 战斗配置与卡牌规则读取玩家背包的入口（保留旧 BagManager 的调用方式） */
export const BagManager = {
  getInstance: () => ({
    hasCard: (id: string) => (inventorySource()[id] ?? 0) > 0,
    /** 背包里所有已知卡牌，作为选牌界面的候选 */
    getCardDeckForGame: (): Record<string, number> => {
      const deck: Record<string, number> = {};
      for (const [id, n] of Object.entries(inventorySource())) {
        if (n > 0 && CARD_TEMPLATES[id]) deck[id] = n;
      }
      return deck;
    },
  }),
};
