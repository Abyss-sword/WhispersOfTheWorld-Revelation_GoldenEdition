// 卡牌游戏数据接口
export interface CardGameEventData {
    player: {
        hp: number;
        maxHp: number;
        lastPlayedCard?: string | null;
    };
    opponent: {
        hp: number;
        maxHp: number;
        lastPlayedCard?: string | null;
    };
    turn: number;
    totalTurns: number;
    score: number;
    /** 无尽模式里已经击败的层数。玩家倒下时写入。 */
    layersCleared?: number;
}

// 卡牌游戏配置接口
export interface CardGameConfig {
    tutorial?: boolean;
    restartDeck?: Record<string, number>;
    /** Story-earned cards highlighted in deck building and drawn first if selected. */
    featuredCards?: string[];
    storyContext?: { title: string; description: string };
    player?: {
        actionPoints?: number | (() => number);          // 玩家初始行动力
        hp?: number | (() => number);                    // 玩家初始血量
        maxHp?: number | (() => number);                 // 玩家最大血量
        deck?: Record<string, number> | (() => Record<string, number>);  // 玩家牌组配置，格式为 { 牌的id: 数量 }
        drawCount?: number | (() => number);             // 玩家每回合抽牌数，默认为1
        initialDrawCount?: number | (() => number);      // 玩家游戏开始时初始抽牌数，默认为3
        name?: string;                  // 玩家名字
        initialBuffs?: Array<{          // 玩家初始buff
            id: string;                 // buff的id
            duration?: number;          // 持续时间
            target?: 'self' | 'other' | 'both';  // 目标
        }>; 
    };
    
    opponent?: {
        actionPoints?: number | (() => number);          // 对手初始行动力
        hp?: number | (() => number);                    // 对手初始血量
        maxHp?: number | (() => number);                 // 对手最大血量
        deck?: Record<string, number> | (() => Record<string, number>);  // 对手牌组配置，格式为 { 牌的id: 数量 }
        drawCount?: number | (() => number);             // 对手每回合抽牌数，默认为1
        initialDrawCount?: number | (() => number);      // 对手游戏开始时初始抽牌数，默认为3
        name?: string;                  // 对手名字
        initialBuffs?: Array<{          // 对手初始buff
            id: string;                 // buff的id
            duration?: number;          // 持续时间
            target?: 'self' | 'other' | 'both';  // 目标
        }>; 
    };
    
    // 添加背景音乐配置
    bgm?: string;                       // 卡牌游戏背景音乐
    
    // 灾厄之主各阶段背景音乐配置
    disasterLordBgm?: {
        phase1?: string;                // 灾厄之主第一阶段背景音乐
        phase2?: string;                // 灾厄之主第二阶段背景音乐
        phase3?: string;                // 灾厄之主第三阶段背景音乐
    };
    
    // 添加背景图片配置
    backgroundImage?: string;           // 卡牌游戏背景图片路径

    /** 敌人倒下后换上下一层，直到玩家生命归零。 */
    endless?: boolean;
    
    // 添加选牌配置
    deckSelection?: {
        minDeckSize?: number;           // 玩家选牌时最小卡组数量
        maxDeckSize?: number;           // 玩家选牌时最大卡组数量
    };
}
