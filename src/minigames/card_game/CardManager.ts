// 默认卡组（战斗配置未指定玩家卡组时使用）
// 数值以 CardData.ts 为准，此处只用于兜底
export const DEFAULT_PLAYER_DECK: Record<string, number> = {
    "punch": 1,      // 拳击：1攻 0行动
    "parry": 1,      // 招架：1攻 1行动 对方减少1行动
    "hook": 1,       // 勾拳：3攻 2行动
    "dodge": 1,      // 闪避：3防 1行动
    "combo": 1       // 连击：下张牌伤害*2 0行动
};

export class CardManager {
    private static instance: CardManager;

    public static getInstance(): CardManager {
        if (!CardManager.instance) CardManager.instance = new CardManager();
        return CardManager.instance;
    }

    public getPlayerDeck(): Record<string, number> {
        return { ...DEFAULT_PLAYER_DECK };
    }
}
