/**
 * 战斗配置注册表（key = 场景knot.节点stitch，对应剧本里的 #game:<key>）
 * 由旧场景数据原样迁移；战斗结束后的分支在各 .ink 文件里。
 */
import type { BattleSpec } from '../engine/battles';
import { BagManager, CARD_TEMPLATES, battleFlags } from '../engine/battles';
import type { CardGameEventData } from '../minigames/types';

/** Two ways to face the same threat: neither choice changes the enemy's strength. */
function resolveTrial(card: 'shared_guard' | 'seize_momentum'): BattleSpec {
  const guard = card === 'shared_guard';
  return {
    game: 'card_game',
    config: {
      player: { hp: 25, maxHp: 25, actionPoints: 3, drawCount: 2, initialDrawCount: 3, deck: () => BagManager.getInstance().getCardDeckForGame() },
      opponent: { name: '恶魂分身', hp: 24, maxHp: 24, actionPoints: 2, drawCount: 1, initialDrawCount: 3, deck: { ghast_lunge: 3, ghast_breath: 2, ghast_shroud: 2 } },
      deckSelection: { minDeckSize: 7, maxDeckSize: 10 },
      featuredCards: [card],
      storyContext: {
        title: guard ? '保护光泠 · 并肩守护' : '先夺泪滴 · 孤注锋芒',
        description: guard ? '1行动：获得4防御，再造成2攻击。接住进攻，再与同伴一起反击。' : '1行动：先承受2真攻，再造成6攻击。抢攻更快，但要留意自己的生命。',
      },
      backgroundImage: 'sc3.1/3-1-13.webp',
      bgm: 'ehun',
    },
    events: [{
      id: 'resolve_technique_used',
      condition: (data: CardGameEventData) => data.player.lastPlayedCard === card,
      triggerConfig: { onlyOnce: true, conflict: true },
      elements: { name: '光泠', text: guard ? '接住了！别急，我会和你一起找反击的空隙。' : '我看见你的攻势了。也看着自己的伤势，别把所有退路都押出去。' },
    }],
  };
}

export const BATTLES: Record<string, BattleSpec> = {
  'chapter_0_scene_3_0.protect_resolve_trial': resolveTrial('shared_guard'),
  'chapter_0_scene_3_0.seize_resolve_trial': resolveTrial('seize_momentum'),
  "chapter_0_scene_1_0.test_game1": {
    game: "card_game",
    config: {
                    player: {
                        actionPoints: 2,
                        hp: 15,
                        maxHp: 15,
                        deck: () => {
                            const bagManager = BagManager.getInstance();
                            return bagManager.getCardDeckForGame();
                        },
                        drawCount: 2,           // 玩家每回合抽2张牌
                        initialDrawCount: 3     // 玩家开始时抽3张牌
                    },
                    deckSelection: {
                        minDeckSize: 7,   // 设置最小选牌数量
                        maxDeckSize: 10,   // 设置最大选牌数量
                    },
                    opponent: {
                        name: "巨石",
                        actionPoints: 1,
                        hp: 10,
                        maxHp: 10,
                        deck: {
                            "little_stone": 2,
                            "strange_stone": 2,
                            "bedrock": 2,
                            "large_rock": 2,
                        },
                        drawCount: 1,           // 对手每回合抽1张牌
                        initialDrawCount: 3     // 对手开始时抽3张牌
                    },
                    backgroundImage: "sc1.1/1-1-0.webp",
                    bgm: "bgm29"
                },
    events: [
                    {
                        id: 'opponent_critical_health',
                        condition: (gameData: CardGameEventData) => {
                            // 条件：玩家已出牌 且 对手血量降到5以下
                            return gameData.player.lastPlayedCard !== null &&
                                gameData.opponent.hp <= 5&&gameData.opponent.hp >0;
                        },
                        elements: {
                            name: '光泠',
                            text: '加油，就要成功了'
                        },
                        next: "player_first_attack_1",
                        triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
                    },],
  },
  "chapter_0_scene_1_0.test_game2": {
    game: "card_game",
    config: {
                    player: {
                        actionPoints: 2,
                        hp: 25,
                        maxHp: 25,
                        deck: () => {
                            const bagManager = BagManager.getInstance();
                            return bagManager.getCardDeckForGame();
                        },
                        drawCount: 2,           // 玩家每回合抽2张牌
                        initialDrawCount: 3     // 玩家开始时抽3张牌
                    },
                    deckSelection: {
                        minDeckSize: 7,   // 设置最小选牌数量
                        maxDeckSize: 10,   // 设置最大选牌数量
                    },
                    opponent: {
                        name: "巨石",
                        actionPoints: 1,
                        hp: 20,
                        maxHp: 20,
                        deck: {
                            "little_stone": 1,
                            "strange_stone": 1,
                            "bedrock": 1,
                            "large_rock": 1,
                            "red_stone": 2,
                            "diamond": 2,
                            "crushed_stone": 2,
                            "pebble": 2,
                            "meteorite": 1,
                        },
                        drawCount: 2,           // 对手每回合抽1张牌
                        initialDrawCount: 3     // 对手开始时抽3张牌
                    },
                    backgroundImage: "sc1.1/1-1-0.webp",
                    bgm: "bgm30"
                },
    events: [
                    {
                        id: 'opponent_critical_health',
                        condition: (gameData: CardGameEventData) => {
                            // 条件：玩家已出牌 且 对手血量降到5以下
                            return gameData.player.lastPlayedCard !== null &&
                                gameData.opponent.hp <= 5&&gameData.opponent.hp >0;
                        },
                        elements: {
                            name: '光泠',
                            text: '加油，就要成功了'
                        },
                        next: "player_first_attack_1",
                        triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
                    },],
  },
  "chapter_0_scene_2_0.test_game3": {
    game: "card_game",
    config: {
                        player: {
                            actionPoints: 1,
                            hp: 25,
                            maxHp: 25,
                             deck: () => {
                                const bagManager = BagManager.getInstance();
                                return bagManager.getCardDeckForGame();
                            },
                            drawCount: 2,           // 玩家每回合抽2张牌
                            initialDrawCount: 3 ,    // 玩家开始时抽3张牌
                        },
                        deckSelection: {
                        minDeckSize: 10,   // 设置最小选牌数量
                        maxDeckSize: 15,   // 设置最大选牌数量
                    },
                        opponent: {
                            name:"巫婆",
                            actionPoints: 2,
                            hp: 15,
                            maxHp: 15,
                            deck: {
                                "ill_fitting_robe": 1,        
                                "faded_page": 2,         
                                "eerie_candlelight": 2, 
                                "boring_staff": 2, 
                                "useless_potion":2,
                                "wise_hat":2,
                                "annoying_clock":2,       
                            },
                            drawCount: 3,           // 对手每回合抽3张牌
                            initialDrawCount: 4     // 对手开始时抽4张牌
                        },
                        backgroundImage:"game/wupo.webp",
                        bgm:"wupo"
                    },
    events: [
                    {
                        id: 'opponent_critical_health',
                        condition: (gameData: CardGameEventData) => {
                            
                            // 条件：玩家已出牌 且 对手血量降到15以下
            
                                return gameData.player.lastPlayedCard !== null &&
                                gameData.opponent.hp <= 15&&gameData.opponent.hp >0;
                                
                            // 如果满足条件，则标记为已触发
                            
                        },
                        elements: {
                            name: '光泠',
                            text: '注意利用她的钟表！'
                        },
                        next: "player_first_attack_1",
                        triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
                    },],
  },
  "chapter_0_scene_2_1.test_game1": {
    game: "card_game",
    config: {
          player: {
            actionPoints: 2,
            hp: 35,
            maxHp: 35,
            deck: () => {
              const bagManager = BagManager.getInstance();
              return bagManager.getCardDeckForGame();
            },
            drawCount: 2,           // 玩家每回合抽2张牌
            initialDrawCount: 3     // 玩家开始时抽3张牌
          },
          deckSelection: {
            minDeckSize: 10,   // 设置最小选牌数量
            maxDeckSize: 15,   // 设置最大选牌数量
          },
          opponent: {
            name: "虚樹",
            actionPoints: 2,
            hp: 20,
            maxHp: 20,
            deck: {
              "mechanical_shield": 2,
              "nano_armor": 2,
              "mechanical_defense": 2,
              "mechanical_arm_swing": 2,
              "worn_gear": 2,
              "expired_oil": 2,
              "full_battery_bomb": 2
            },
            drawCount: 2,           // 对手每回合抽1张牌
            initialDrawCount: 4     // 对手开始时抽3张牌
          },
          backgroundImage: "game/xushu.webp",
          bgm: "xushu"
        },
  },
  "chapter_0_scene_2_1.test_game4": {
    game: "card_game",
    config: {
          player: {
            actionPoints: 2,
            hp: 35,
            maxHp: 35,
            deck: () => {
              const bagManager = BagManager.getInstance();
              return bagManager.getCardDeckForGame();
            },
            drawCount: 2,           // 玩家每回合抽2张牌
            initialDrawCount: 3,    // 玩家开始时抽3张牌
          },
          deckSelection: {
            minDeckSize: 10,   // 设置最小选牌数量
            maxDeckSize: 20,   // 设置最大选牌数量
          },
          opponent: {
            name: "国王",
            actionPoints: 4,
            hp: 15,
            maxHp: 15,
            deck: {
              "mechanical_sentry": 2,
              "mechanical_factory": 2,
              "full_battery_bomb": 2,
              "mechanical_arm_swing": 2,
              "mechanical_guard": 2,
              "unexpired_oil": 2,
              "brand_new_gear": 1,
              "mechanical_crushed_stone": 1,
              "mechanical_meteorite": 1,
            },
            drawCount: 3,           // 对手每回合抽3张牌
            initialDrawCount: 4,    // 对手开始时抽4张牌
            initialBuffs: [  // 设置初始buff
              {
                id: "the_king",
                duration: -1,
                target: "self"
              }
            ],
          },
          backgroundImage: "game/chilun.webp",
          bgm: "guowang"
        },
    events: [
          {
            id: 'opponent_critical_health',
            condition: (gameData: CardGameEventData) => {
              return gameData.opponent.hp <= 5&&gameData.opponent.maxHp == 15&&gameData.opponent.hp > 0;
            },
            elements: {
              name: '国王',
              text: '有点意思，看来要有些强力的手牌才行。'
            },
            triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
          },
          {
            id: 'player_first_attack_1',
            condition: (gameData: CardGameEventData) => {
              return gameData.player.lastPlayedCard !== null &&gameData.opponent.hp <=20&&gameData.opponent.maxHp == 20;
            },
            elements: {
              name: '国王',
              text: '送你些好东西，你会喜欢的。'
            },
            triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
          },
          {
                        id: 'opponent_critical_health_1',
                        condition: (gameData: CardGameEventData) => {  
                            // 条件：玩家已出牌 且 对手血量降到15以下
                                return gameData.player.lastPlayedCard !== null &&
                                gameData.opponent.hp <=15&&gameData.opponent.maxHp == 15&&gameData.opponent.hp >5;
                            // 如果满足条件，则标记为已触发
                        },
                        elements: {
                            name: '光泠',
                            text: '小心他的满蓄炸弹（尤其是二阶段）！'
                        },
                        triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
                    },
        ],
  },
  "chapter_0_scene_3_0.test_game4": {
    game: "card_game",
    config: {
                        player: {
                            actionPoints: 4,
                            hp: 45,
                            maxHp: 45,
                             deck: () => {
                                const bagManager = BagManager.getInstance();
                                return bagManager.getCardDeckForGame();
                            },
                            drawCount: 2,           // 玩家每回合抽2张牌
                            initialDrawCount: 3 ,    // 玩家开始时抽3张牌
                        },
                        deckSelection: {
                        minDeckSize: 10,   // 设置最小选牌数量
                        maxDeckSize: 20,   // 设置最大选牌数量
                    },
                        opponent: {
                            name:"梅菲斯特",
                            actionPoints: 4,
                            hp: 25,
                            maxHp: 25,
                            deck: {
                                 "reapers_whisper": 3,
                                 "reapers_groan": 3,
                            },
                            drawCount: 2,           // 对手每回合抽3张牌
                            initialDrawCount: 4 ,    // 对手开始时抽4张牌
                          },
                        backgroundImage:"game/meifeisite.webp",
                        bgm:"sishen"
                    },
  },
  "chapter_0_scene_3_0.test_game5": {
    game: "card_game",
    config: {
                        player: {
                            actionPoints: 4,
                            hp: 45,
                            maxHp: 45,
                             deck: () => {
                                const bagManager = BagManager.getInstance();
                                return bagManager.getCardDeckForGame();
                            },
                            drawCount: 2,           // 玩家每回合抽2张牌
                            initialDrawCount: 3 ,    // 玩家开始时抽3张牌
                        },
                        deckSelection: {
                        minDeckSize: 15,   // 设置最小选牌数量
                        maxDeckSize: 20,   // 设置最大选牌数量
                    },
                        opponent: {
                            name:"鬼怪",
                            actionPoints: 4,
                            hp: 25,
                            maxHp: 25,
                            deck: {
                                 "mountain_ghoul":3,
                                "forest_ghoul":1,
                                 "drowned_ghoul":2,
                                 "hungry_ghoul":2,
                                 "lonely_ghoul":2,
                                 "stingy_ghoul":1,
                            },
                            drawCount: 5,           // 对手每回合抽3张牌
                            initialDrawCount: 6 ,    // 对手开始时抽4张牌
                          },
                        backgroundImage:"game/guiguai.webp",
                        bgm:"guiguai"
                    },
  },
  "chapter_0_scene_3_0.test_game6": {
    game: "card_game",
    config: {
                            player: {
                                actionPoints: 4,
                                hp: 35,
                                maxHp: 35,
                                 deck: () => {
                                    const bagManager = BagManager.getInstance();
                                    return bagManager.getCardDeckForGame();
                                },
                                drawCount: 2,           // 玩家每回合抽2张牌
                                initialDrawCount: 3 ,    // 玩家开始时抽3张牌
                            },
                            deckSelection: {
                            minDeckSize: 15,   // 设置最小选牌数量
                            maxDeckSize: 20,   // 设置最大选牌数量
                        },
                            opponent: {
                                name:"恶魂",
                                actionPoints: 6,
                                hp: 30,
                                maxHp: 30,
                                deck: {
                                    "yin_spirit": 2,        
                                    "yang_spirit": 2,         
                                    "curse": 2, 
                                    "devour": 2, 
                                    "will_o_wisp":2,      
                                },
                                drawCount: 4,           // 对手每回合抽3张牌
                                initialDrawCount: 6 ,    // 对手开始时抽6张牌
                            initialBuffs: [  // 设置初始buff
                                {
                                     id: "ghast",
                                     duration: -1,
                                     target: "self"
                                 }
                             ],
                              },
                            backgroundImage:"game/ehun.webp",
                            bgm:"ehun"
                        },
    events: [
          {
            id: 'opponent_critical_health_2',
            condition: (gameData: CardGameEventData) => {
              return gameData.opponent.hp <= 30&&gameData.opponent.maxHp ==30 &&gameData.opponent.hp >10;
            },
            elements: {
              name: '恶魂',
              text: '鐑у厜锛屽噺灏戜綘鐨勬鍣ㄥ拰琛屽姩鑳藉姏！（烧光，减少你的武器和行动能力）'
            },
            triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
          },
          {
            id: 'player_first_attack_2',
            condition: (gameData: CardGameEventData) => {
              return gameData.player.lastPlayedCard !== null &&gameData.opponent.hp <=10&&gameData.opponent.maxHp == 30;
            },
            elements: {
              name: '恶魂',
              text: '准备接受我的诅咒吧！'
            },
            triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
          },
          {
                        id: 'opponent_critical_health_3',
                        condition: (gameData: CardGameEventData) => {  
                            // 条件：玩家已出牌 且 对手血量降到15以下
                                return gameData.opponent.hp <=25&&gameData.opponent.maxHp == 25;
                            // 如果满足条件，则标记为已触发
                        },
                        elements: {
                            name: '光泠',
                            text: '注意它第二阶段的特质！'
                        },
                        triggerConfig: {
                            onlyOnce: true,
                            conflict: true
                        }
                    },
        ],
  },
  "chapter_0_scene_4_0.test_game8": {
    game: "card_game",
    config: {
            player: {
                actionPoints: 5,
                hp: 60,
                maxHp: 60,
                 deck: () => {
                    const bagManager = BagManager.getInstance();
                    return bagManager.getCardDeckForGame();
                },
                drawCount: 3,           // 玩家每回合抽2张牌
                initialDrawCount: 5 ,    // 玩家开始时抽3张牌
            },
            deckSelection: {
                minDeckSize: 15,   // 设置最小选牌数量
                maxDeckSize: 20,   // 设置最大选牌数量
            },
            opponent: {
                name:"灾厄之主",
                actionPoints: 6,
                hp:30 ,
                maxHp: 30,
                deck: {
                    "little_stone": 1,        
                    "strange_stone": 1,         
                    "bedrock": 1, 
                    "large_rock": 1,
                    "red_stone":2,
                    "diamond":2,
                    "crushed_stone":2,
                    "pebble":2,
                    "meteorite":1,        
                },
                drawCount: 6,           // 对手每回合抽3张牌
                initialDrawCount: 6 ,    // 对手开始时抽6张牌
                initialBuffs: [  // 设置初始buff
                    {
                        id: "disaster_lord_phase1",
                        duration: -1,
                        target: "self"
                    }
                ],
            },
            backgroundImage:"game/zaiezhizhu.webp",
            bgm:"zaiezhizhu",
            disasterLordBgm: {
                phase1: "zaiezhizhu_phase2",      // 灾厄之主第一阶段使用原来第二阶段的音乐
                phase2: "zaiezhizhu",             // 灾厄之主第二阶段使用原来第一阶段的音乐
                phase3: "zaiezhizhu"              // 灾厄之主第三阶段使用原来第一阶段的音乐
            }
        },
    setup: () => {
        // 设置特殊对战标志，使得灾厄之主第三阶段不会给玩家卡牌
        battleFlags.disasterLordFinal = true;
    },
  },
  "chapter_0_scene_4_0.ending_32_5": {
    game: "card_game",
    config: {
                            player: {
                                actionPoints: 5,
                                hp: 60,
                                maxHp: 60,
                                 deck: () => {
                                    const bagManager = BagManager.getInstance();
                                    return bagManager.getCardDeckForGame();
                                },
                                drawCount: 6,           // 玩家每回合抽6张牌
                                initialDrawCount: 5 ,    // 玩家开始时抽5张牌
                            },
                            deckSelection: {
                            minDeckSize: 15,   // 设置最小选牌数量
                            maxDeckSize: 20,   // 设置最大选牌数量
                        },
                            opponent: {
                              name:"灾厄之主",
                                actionPoints: 6,
                                hp:30 ,
                                maxHp: 30,
                                deck: {
                                    "little_stone": 1,        
                                "strange_stone": 1,         
                                "bedrock": 1, 
                                "large_rock": 1,
                                "red_stone":2,
                                "diamond":2,
                                "crushed_stone":2,
                                "pebble":2,
                                "meteorite":1,        
                                },
                                drawCount: 6,           // 对手每回合抽3张牌
                                initialDrawCount: 6 ,    // 对手开始时抽6张牌
                           initialBuffs: [  // 设置初始buff
                                {
                                     id: "disaster_lord_phase1",
                                     duration: -1,
                                     target: "self"
                                 }
                             ],
                              },
                            backgroundImage:"game/zaiezhizhu.webp",
                            bgm:"zaiezhizhu",
                            disasterLordBgm: {
                                phase1: "zaiezhizhu_phase2",      // 灾厄之主第一阶段使用原来第二阶段的音乐
                                phase2: "zaiezhizhu",             // 灾厄之主第二阶段使用原来第一阶段的音乐
                                phase3: "zaiezhizhu"              // 灾厄之主第三阶段使用原来第一阶段的音乐
                            }
                        },
  },
};

// 保持 import 被引用（部分配置函数里会用到）
void BagManager; void CARD_TEMPLATES;
export type { CardGameEventData };
