import { MiniGame } from "../MiniGame";
import type { CardGameConfig, CardGameEventData } from "../types";
import { CARD_TEMPLATES } from "./data/CardData";
import { Card, CardType } from "./models/Card";
import { Player } from "./models/Player";
import { CardGameState } from "./models/GameState";
import { CardService, BuffService } from "./services/CardService";
import { PlayerService } from "./services/PlayerService";
import { GameService } from "./services/GameService";
import { UIManager } from "./components/UIManager";
import { DEFAULT_PLAYER_DECK } from "./CardManager";
import { AudioManager, type AudioAdapter } from "./audioCompat";
import { audio } from "../../engine/audio";
import { resetBattleFlags } from "../../engine/battles";
import { settings, updateVolume, prefersReducedMotion } from "../../engine/settings";
import { bgUrl, imageUrl } from "../../engine/assets";
import { DeckSelection } from "./DeckSelection";
import { activeProfileId, profileStore } from '../../engine/profiles';
import { readExperience, updateExperience } from '../../engine/player-experience';
import { recommendedDeck, fitDeck, deckSize, type BattleExperience } from './experience';
import { ENDLESS_ACHIEVEMENT_LAYERS, endlessFoe } from './endless';
import { ACHIEVEMENT_BY_ID } from '../../data/achievements';
import { toast } from '../../app/toast';
import { lang, tr } from '../../app/i18n';


// 卡牌游戏类
class CardGame extends MiniGame {
    static readonly HTML_TEMPLATE = `
        <div id="card-game-container" style="width:100%;height:100%;position:relative;color:#ffffff;font-family:'Courier New', monospace;overflow:hidden;">
          <!-- 背景图片层 -->
            <div id="card-game-background" style="position:absolute;top:0;left:0;width:100%;height:100%;z-index:0;background-color:#38383a;background-size:cover;background-position:center;background-repeat:no-repeat;"></div>
            
            <!-- 末日风格背景纹理 -->
            <div style="position:absolute;top:0;left:0;width:100%;height:100%;background-image:radial-gradient(circle at 10% 20%, rgba(139, 0, 0, 0.1) 0%, transparent 20%),radial-gradient(circle at 90% 80%, rgba(139, 0, 0, 0.1) 0%, transparent 20%);z-index:1;"></div>  
            <div id="game-ui" style="position:absolute;top:2%;left:2%;z-index:10;display:none;"> <!-- 使用百分比替代固定像素 -->
                <div id="score" style="font-size:1.5em;margin-bottom:0.5em;background:rgba(0,0,0,0.7);padding:0.5em 1em;border-radius:0.3em;border:1px solid #5f5f5fff;box-shadow:0 0 0.6em rgba(212, 175, 55, 0.3);">分数: 0</div>
                <div id="game-over" class="hidden" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.9);padding:2em;border-radius:0.6em;text-align:center;display:none;z-index:20;border:0.1em solid #a7a7a7ff;box-shadow:0 0 1.2em rgba(164, 164, 164, 0.5);">
                    <h2 style="color:#ffffff;margin-top:0;margin-bottom:1.2em;text-transform:uppercase;letter-spacing:0.1em;">游戏结束</h2>
                    <div id="final-score" style="margin-bottom:1.2em;font-size:1.1em;">最终结果</div>
                    <button id="restart-button" style="padding:0.7em 1.5em;font-size:1em;background:linear-gradient(to bottom, #5a5a5a, #3a3a3a);color:#ffffff;border:1px solid #8B7D6B;border-radius:0.5em;cursor:pointer;margin-top:0.6em;letter-spacing:0.06em;box-shadow:0 0 0.6em rgba(139, 125, 107, 0.5);transition:all 0.3s;font-family:'Courier New', monospace;">重新开始</button>
                </div>
            </div>
            

            <!-- 音量控制区域 -->
            <div id="volume-control-container" style="position:absolute;top:0;left:0;z-index:999;height:30%;width:30px;">
                <!-- 音量控制切换按钮 -->
                <div id="volume-toggle" style="position:fixed;top:30%;left:0;width:30px;height:60px;background:rgba(0,0,0,0.7);border-top-right-radius:10px;border-bottom-right-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;border:1px solid #8B7D6B;border-left:none;box-shadow:2px 0 5px rgba(0,0,0,0.5);transform:translateY(-50%);z-index:101;">
                    <span id="volume-icon" style="color:#d4af37;font-size:18px;">🔊</span>
                </div>
                
                <!-- 音量控制面板 -->
                <div id="volume-panel" style="position:fixed;top:0;left:0;height:30%;width:250px;background:rgba(0,0,0,0.95);padding:20px;box-sizing:border-box;border:2px solid #d4af37;border-left:none;border-top-right-radius:10px;border-bottom-right-radius:10px;box-shadow: 5px 0 15px rgba(0,0,0,0.5);transform:translateX(-100%);transition:transform 0.3s ease;z-index:100;">
                    <button id="close-volume-panel" style="position:absolute;top:10px;right:10px;background:#d4af37;color:#000;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;font-weight:bold;">&times;</button>
                    <div style="display:flex;flex-direction:column;gap:20px;margin-top:30px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span style="font-size:16px;color:#d4af37;">背景音乐</span>
                            <span id="bgm-volume-value" style="font-size:16px;color:#d4af37;">100%</span>
                        </div>
                        <input type="range" id="bgm-volume-slider" min="0" max="100" value="100" style="width:100%;height:10px;background:#333;border-radius:5px;outline:none;-webkit-appearance:none;">
                        
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span style="font-size:16px;color:#d4af37;">游戏音效</span>
                            <span id="sfx-volume-value" style="font-size:16px;color:#d4af37;">100%</span>
                        </div>
                        <input type="range" id="sfx-volume-slider" min="0" max="100" value="100" style="width:100%;height:10px;background:#333;border-radius:5px;outline:none;-webkit-appearance:none;">
                    </div>
                </div>
            </div>
            
            <div id="music-visualizer" style="position:absolute;top:50vh;left:0;width:30px;height:30vh;display:flex;flex-direction:column;justify-content:center;align-items:center;z-index:99;transform:translateY(-50%);">
            </div>
            
            <style>
                /* 灾厄之主阶段转换动画 */
                @keyframes disasterLordPhaseTransition {
                    0% { opacity: 0; }
                    50% { opacity: 1; }
                    100% { opacity: 0; }
                }
                
                .disaster-lord-phase-text {
                    animation: disasterLordPhaseTransition 3s ease-in-out;
                }
                
                /* 音乐可视化条响应式设计 */
                @media (max-width: 768px) {
                    #music-visualizer div {
                        height: 2vh;
                        margin: 0.4vh 0;
                        border-radius: 0.6vh;
                        min-height: 5px;
                    }
                }
                
                @media (max-width: 480px) {
                    #music-visualizer div {
                        height: 1.8vh;
                        margin: 0.3vh 0;
                        border-radius: 0.4vh;
                        min-height: 4px;
                    }
                }
                }
            </style>
            
            <!-- 对手信息区域 (右上角) -->
            <div id="opponent-info-container" style="position:absolute;top:0%;right:0%;z-index:10;background:linear-gradient(145deg, #2c2c2c, #1a1a1a);padding:1%;border-radius:0.5em;border:1px solid #8B7D6B;min-width:15%;box-shadow:0 0 1em rgba(139, 125, 107, 0.6);">
                <div id="opponent-info" style="text-align:center;"></div>
            </div>
            
            <!-- 玩家信息区域 (右下角) -->
            <div id="player-info-container" style="position:absolute;bottom:8%;right:0%;z-index:10;background:linear-gradient(145deg, #2c2c2c, #1a1a1a);padding:1%;border-radius:0.5em;border:1px solid #8B7D6B;min-width:15%;box-shadow:0 0 1em rgba(139, 125, 107, 0.6);">
                <div id="player-info" style="text-align:center;"></div>
            </div>
            
                        <!-- 调试信息区域 -->
            <div id="debug-info" style="position:absolute;bottom:1%;left:1%;background:rgba(0,0,0,0.8);padding:1%;border-radius:0.3em;z-index:1000;width:20%;border:1px solid #8B7D6B;box-shadow:0 0 0.6em rgba(139, 125, 107, 0.5);display:none;">
                <h3 style="margin-top:0;color:#ffffff;border-bottom:1px solid #7d7c7aff;padding-bottom:0.3em;">调试信息</h3>
                <div id="debug-content" style="font-size:0.75em;"></div>
            </div>
                    
                <!-- Buff说明控制区域 -->
            <div id="buff-info-control-container" style="position:absolute;bottom:0;left:0;z-index:999;height:70%;width:30px;">
                <!-- Buff说明切换按钮 -->
                <div id="buff-info-toggle" style="position:fixed;top:70%;left:0;width:30px;height:60px;background:rgba(0,0,0,0.7);border-top-right-radius:10px;border-bottom-right-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;border:1px solid #8B7D6B;border-left:none;box-shadow:2px 0 5px rgba(0,0,0,0.5);transform:translateY(-50%);z-index:101;">
                    <span id="buff-info-icon" style="color:#d4af37;font-size:18px;">ⓘ</span>
                </div>
                
                <!-- Buff说明面板 -->
                <div id="buff-info-panel" style="position:fixed;bottom:0;left:0;height:70%;width:250px;background:rgba(0,0,0,0.95);padding:20px;box-sizing:border-box;border:2px solid #d4af37;border-left:none;border-top-right-radius:10px;border-bottom-right-radius:10px;box-shadow: 5px 0 15px rgba(0,0,0,0.5);transform:translateX(-100%);transition:transform 0.3s ease;z-index:100;">
                    <button id="close-buff-panel" style="position:absolute;top:10px;right:10px;background:#d4af37;color:#000;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;font-weight:bold;">&times;</button>
                    <h3 style="color:#d4af37;margin-top:30px;margin-bottom:15px;text-align:center;border-bottom:1px solid #7d7c7aff;padding-bottom:10px;">Buff说明</h3>
                    <div id="buff-info-content" style="overflow-y:auto;height:calc(100% - 80px);">
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">防御(defence)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">抵挡对手的伤害，每抵挡一点防御减少一点，下次玩家出牌回合时消失。</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">真防(true_defence)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">抵挡对手的伤害，每抵挡一点防御减少一点，不会在下个玩家出牌回合消失，受到攻击时会先消耗防御，之后再消耗真防；只要真防存在，则每回合扣除对方1滴血</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">单次攻击加成(attack_increase_once)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">下次攻击的伤害增加指定点数，使用后buff消失。</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">连击(combo)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">下次伤害翻倍，作用后buff消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">免疫(immunication)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">免疫以后指定次数伤害；每免疫一次减一层</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">不治(incurable)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">无法回血</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">坚硬(hard)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">回合开始获得5点防御，buff消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">真坚(true_hard)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">回合开始获得5真防，buff消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">锋利(sharp)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">攻击永久增加指定数值，buff一直保持</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">转化(transfer)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">将攻击伤害转化为真防，buff每回合层数-1</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">电池炸弹(battery_bomb)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合受到2真攻，获得1真防，当真防大于5时，9攻击，buff消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">国王(the_king)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">受到致命伤害时，血量上限+5，恢复所有血量，对方获得机械炸弹3层，机械炸弹卡牌3张，buff消失。自己手牌变为满蓄电池炸弹六张</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">机械哨兵(mechanical_sentry)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">本回合"机械哨兵"卡片牌伤害增加指定数值，下回合buff消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">机械炸弹(mechanical_bomb)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合受到指定点数伤害，只能通过特定卡牌去消除buff</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">机械护卫队(mechanical_guard)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">使用机械护卫队卡牌时，行动力增加指定数值，buff一直保持</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">延迟攻击(delay_attack)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">下回合进行指定点数攻击</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">传导(conduction)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">本回合造成的攻击，会等量转换为真防</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">禁言(ban)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">本回合无法再出牌</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">雾(fog)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">无法看见血量、行动值等数值</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">恶魂(ghast)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">受到致命伤害时，血量上限-10，恢复所有血量，对方血量上限减少一半，恢复所有血量，获得雾buff</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">虚幻咒语(unreal_spell)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合进行1攻击，增加1行动，buff一直保持且可叠加</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">蚀心(erosive_heart)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">所有攻击变为真攻，buff一直保持</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">腐蚀(erosive)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合受到攻击</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">影子(shadow)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">复制上一张牌效果，作用后消失</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">灾厄之主第一阶段(disaster_lord_phase1)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">标记阶段。手牌上限仍是7，行动点不因此增加。</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;border-bottom:1px solid #555;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">灾厄之主第二阶段(disaster_lord_phase2)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合结束清除玩家剩余行动点，手牌中添加10张机械炸弹</p>
                        </div>
                        <div class="buff-info-item" style="margin-bottom:15px;padding-bottom:10px;">
                            <h4 style="color:#4CAF50;margin:0 0 5px 0;">灾厄之主第三阶段(disaster_lord_phase3)</h4>
                            <p style="margin:0;font-size:14px;color:#ccc;">每回合结束清除玩家剩余行动点，血量上限减为6</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <style>
                 :root {
                    --card-w: 110px;
                    --card-h: 160px;
                    --spread-angle: 16deg;
                    /* 新增玩家卡牌大小控制变量 */
                    --player-card-w: 15.6vh;
                    --player-card-h: 23.4vh;
                    /* 新增玩家手牌区域偏移控制变量 */
                    --player-hand-offset: -4.75%;
                }
                
                @media (max-width: 768px) {
                    :root {
                        --card-w: 70px;
                        --card-h: 100px;
                        --player-card-w: 10vw;
                        --player-card-h: 14vh;
                    }
                    
                    #opponent-info-container, #player-info-container {
                        min-width: 120px;
                        padding: 8px;
                        font-size: 12px;
                    }
                    
                    #game-message {
                        font-size: 16px;
                    }
                    
                    #end-turn-button {
                        padding: 8px 16px;
                        font-size: 14px;
                    }
                    
                    /* 响应式区域背景 */
                    #opponent-area-background, #player-area-background {
                        width: 90%;
                    }
                }
                
                @media (max-width: 480px) {
                    :root {
                        --card-w: 50px;
                        --card-h: 75px;
                        --player-card-w: 8vw;
                        --player-card-h: 12vh;
                    }
                    
                    #opponent-info-container, #player-info-container {
                        min-width: 100px;
                        padding: 5px;
                        font-size: 10px;
                    }
                    
                    #game-message {
                        font-size: 14px;
                    }
                    
                    #end-turn-button {
                        padding: 6px 12px;
                        font-size: 12px;
                    }
                    
                    /* 响应式区域背景 */
                    #opponent-area-background, #player-area-background {
                        width: 95%;
                    }
                }
                
                .deck {
                    position: relative;
                    width: 100%;
                    height: 35vh; /* 使用视口高度单位替代固定像素值 */
                    display: flex;
                    align-items: flex-end;
                    justify-content: center;
                    pointer-events: auto;
                }
                
                @media (max-width: 768px) {
                    .deck {
                        height: 25vh;
                    }
                }
                
                @media (max-width: 480px) {
                    .deck {
                        height: 20vh;
                    }
                }
                
                .card {
                    --i: 0;
                    width: var(--card-w);
                    height: var(--card-h);
                    position: absolute;
                    bottom: 0;
                    left: 50%;
                    transform-origin: 50% 120%;
                    border-radius: 10px;
                    cursor: pointer;
                    overflow: hidden;
                    user-select: none;
                    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6);
                    transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1), opacity 0.22s ease, filter 0.22s ease;
                    background: rgb(226, 218, 197);
                    color: #000;
                    z-index: calc(100 - var(--i));
                }
                
               /* 对手卡牌水平排列 */
                #opponent-hand {
                    height: 180px;
                    gap: 15px;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }
                
                @media (max-width: 768px) {
                    #opponent-hand {
                        height: 120px;
                    }
                }
                
                @media (max-width: 480px) {
                    #opponent-hand {
                        height: 90px;
                    }
                }
                
                #opponent-hand .card {
                    position: relative;
                    left: unset;
                    bottom: unset;
                    transform: none !important;
                    margin: 0 5px;
                    width: var(--card-w);
                    height: var(--card-h);
                    border-radius: 10px;
                    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6);
                    transition: all 0.45s cubic-bezier(0.2, 0.9, 0.25, 1);
                    background: rgb(226, 218, 197);
                    color: #000;
                    z-index: 1;
                }
                
                /* 玩家卡牌扇形展开 */
                .deck.player-hand .card {
                    transform: translateX(calc(var(--centered-offset) * 1px));
                }
                
                .deck.player-hand.open .card {
                    transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-26px);
                }
                
                @media (max-width: 768px) {
                    .deck.player-hand.open .card {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-16px);
                    }
                }
                
                @media (max-width: 480px) {
                    .deck.player-hand.open .card {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-10px);
                    }
                }
                
                /* 悬停预览（其他牌淡出） */
                .deck.player-hand .card.peek {
                    z-index: 1500;
                    transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-76px) scale(1.15);
                    filter: drop-shadow(0 22px 48px rgba(0, 0, 0, 0.7));
                }
                
                @media (max-width: 768px) {
                    .deck.player-hand .card.peek {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-50px) scale(1.15);
                    }
                }
                
                @media (max-width: 480px) {
                    .deck.player-hand .card.peek {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(calc(var(--rotation) * 1deg)) translateY(-35px) scale(1.1);
                    }
                }
                
                .deck.player-hand.dim .card:not(.peek):not(.selected) {
                    opacity: 0.28;
                    filter: grayscale(0.6) brightness(0.6);
                }
                
                /* 选中状态 */
                .deck.player-hand .card.selected {
                    z-index: 1600;
                    transform: translateX(calc(var(--offset) * 1px)) rotate(0deg) translateY(-44px) scale(1.07);
                }
                
                @media (max-width: 768px) {
                    .deck.player-hand .card.selected {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(0deg) translateY(-30px) scale(1.05);
                    }
                }
                
                @media (max-width: 480px) {
                    .deck.player-hand .card.selected {
                        transform: translateX(calc(var(--offset) * 1px)) rotate(0deg) translateY(-20px) scale(1.03);
                    }
                }
                
                /* 出牌 */
                .card.playing {
                    pointer-events: none;
                    transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.25, 1), left 0.6s ease, top 0.6s ease, opacity 0.35s ease;
                    z-index: 2000;
                    background: rgb(226, 218, 197);
                    background-image: url('${imageUrl('beijing.webp')}');
                    background-size: cover;
                    color: #000;
                }
                
                .placed {
                    position: relative;
                    transform: none !important;
                    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
                    background: rgb(226, 218, 197);
                    background-image: url('${imageUrl('beijing.webp')}');
                    background-size: cover;
                    color: #000;
                }
                
                /* 玩家和对手出牌区域的不同边框颜色 */
                #player-played-cards .placed {
                    border: 2px solid #4a9dff;
                }
                
                #opponent-played-cards .placed {
                    border: 2px solid #ff4a4a;
                }
                
                /* 抽牌入堆：class 驱动 */
                .incoming {
                    position: fixed;
                    width: var(--card-w);
                    height: var(--card-h);
                    border-radius: 10px;
                    left: 50%;
                    top: -20vh; /* 使用视口高度单位替代固定像素值 */
                    transform: translate(-50%, 0) scale(0.9);
                    z-index: 2800;
                    opacity: 0.98;
                    transition: left 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                                top 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                                transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                                opacity 0.3s ease-out;
                }
                
                .incoming.center {
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%) scale(1.1);
                }
                
                .incoming.to-deck {
                    transform: scale(1);
                    transition: left 0.7s cubic-bezier(0.27, 0.01, 0.47, 1.01),
                                top 0.7s cubic-bezier(0.27, 0.01, 0.47, 1.01),
                                transform 0.7s cubic-bezier(0.27, 0.01, 0.47, 1.01);
                }
                
                .card-content {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    border-radius: 8px;
                    font-weight: 700;
                    background: 
                        linear-gradient(rgba(226, 218, 197, 0.8), rgba(226, 218, 197, 0.8)),
                        url('${imageUrl('beijing.webp')}');
                    background-size: cover;
                    color: #000;
                    padding: 10px;
                    overflow: hidden;
                }
                
                @media (max-width: 768px) {
                    .card-content {
                        padding: 5px;
                    }
                }
                
                @media (max-width: 480px) {
                    .card-content {
                        padding: 3px;
                    }
                }
                
                .card-name {
                    font-size: 16px;
                    text-align: center;
                    margin-bottom: 5px;
                    color: #000;
                    font-weight: bold;
                }
                
                @media (max-width: 768px) {
                    .card-name {
                        font-size: 12px;
                    }
                }
                
                @media (max-width: 480px) {
                    .card-name {
                        font-size: 10px;
                    }
                }
                
                .card-desc {
                    font-size: 10px;
                    text-align: center;
                    margin: 5px 0;
                    line-height: 1.2;
                    color: #000;
                }
                
                @media (max-width: 768px) {
                    .card-desc {
                        font-size: 8px;
                        margin: 3px 0;
                    }
                }
                
                @media (max-width: 480px) {
                    .card-desc {
                        font-size: 6px;
                        margin: 2px 0;
                    }
                }
                
                .card-details {
                    font-size: 10px;
                    text-align: center;
                    margin-top: 5px;
                    color: #000;
                }
                
                @media (max-width: 768px) {
                    .card-details {
                        font-size: 8px;
                    }
                }
                
                @media (max-width: 480px) {
                    .card-details {
                        font-size: 6px;
                    }
                }
                
                .card-cost {
                    color: #000;
                }
                
                .card-power {
                    color: #000;
                }
                
                .card-priority {
                    color: #000;
                }
                
               /* 出牌区域样式 */
                .played-cards-container {
                    height: 20vh;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 1em;
                    background: rgba(80, 73, 73, 0.8);
                    transition: all 0.5s ease;
                    z-index: 2;
                    padding: 1em;
                    border-radius: 1em;
                    margin: 1em 0;
                    border: 1px solid #8B7D6B;
                    box-shadow: 0 0 15px rgba(139, 125, 107, 0.3);
                    overflow-x: auto;
                }
                
                .played-card {
                    flex-shrink: 0;
                }
                
                @media (max-width: 768px) {
                    .played-cards-container {
                        height: 15vh; /* 增加高度从10vh到15vh */
                        gap: 0.6em;
                        padding: 0.5em;
                    }
                }
                
                @media (max-width: 480px) {
                    .played-cards-container {
                        height: 12vh; /* 增加高度从8vh到12vh */
                        gap: 0.3em;
                        padding: 0.2em;
                    }
                }
            </style>
              
           <!-- 对手区域背景装饰 -->
            <div id="opponent-area-background" style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:70%;height:25vh;background:rgba(135, 124, 124, 0.8);border-bottom-left-radius:20px;border-bottom-right-radius:20px;z-index:0;box-shadow:0 5px 15px rgba(0,0,0,0.5);border:1px solid #8B7D6B;">
                <div style="position:absolute;top:10px;left:10px;right:10px;bottom:10px;border:1px solid rgba(212, 175, 55, 0.3);border-radius:10px;"></div>
                <div style="position:absolute;top:30%;right:5%;width:25px;height:2px;background:#8B7D6B;transform:rotate(20deg);opacity:0.5;"></div>
                <div style="position:absolute;top:70%;left:7%;width:15px;height:2px;background:#8B7D6B;transform:rotate(-30deg);opacity:0.5;"></div>
            </div>
            
            <!-- 对手区域音乐可视化条 -->
            <div id="opponent-visualizer" style="position:absolute;top:2vh;left:10%;width:30px;height:20vh;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;z-index:5;">
                <!-- 可视化条将通过JavaScript动态生成 -->
            </div>
            
            <!-- 对手区域 -->
            <div id="opponent-area" style="height:25vh;width:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;position:relative;z-index:1;">
                <div id="opponent-hand" class="deck opponent-hand" style="width:100%;display:flex;overflow:hidden;"></div>
            </div>
            
           <!-- 中央已出牌区域 -->
            <div id="center-played-cards" class="played-cards-container" style="position:absolute;top:25vh;left:15%;width:70%;height:35vh;z-index:2;"></div>
            
            <!-- 对手buff显示区域 -->
            <div id="opponent-buffs" style="position:absolute;top:20vh;left:15%;width:70%;height:5vh;display:flex;justify-content:center;align-items:center;gap:0.5em;z-index:10;"></div>
            
            <!-- 玩家buff显示区域 -->
            <div id="player-buffs" style="position:absolute;top:60vh;left:15%;width:70%;height:5vh;display:flex;justify-content:center;align-items:center;gap:0.5em;z-index:10;"></div>
            
           <!-- 战场区域 -->
            <div id="battlefield" style="flex:1.5;display:flex;flex-direction:column;justify-content:center;align-items:center;position:relative;z-index:1;position:absolute;bottom:35vh;right:0vh;width:15%;height:35vh;z-index:3;">
                <div id="game-message" style="font-size:1.4em;text-align:center;margin-bottom:1.2em;text-shadow:0 0 0.3em rgba(134, 134, 134, 0.7);max-width:80%;line-height:1.4;z-index:2;"></div>
                <button id="end-turn-button" style="padding:0.7em 2em;font-size:1.1em;background:linear-gradient(to bottom, #5a5a5a, #3a3a3a);color:#d4af37;border:1px solid #bab9b7ff;border-radius:0.5em;cursor:pointer;letter-spacing:0.06em;box-shadow:0 0 1em rgba(139, 125, 107, 0.6);transition:all 0.3s;text-transform:uppercase;z-index:5;font-family:'Courier New', monospace;">结束回合</button>
            </div>
            
            <!-- 玩家区域背景装饰 -->
            <div id="player-area-background" style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:70%;height:35vh;background:rgba(135, 124, 124, 0.8);border-top-left-radius:20px;border-top-right-radius:20px;z-index:0;box-shadow:0 -5px 15px rgba(0,0,0,0.5);border:1px solid #8B7D6B;">
                <div style="position:absolute;top:10px;left:10px;right:10px;bottom:10px;border:1px solid rgba(212, 175, 55, 0.3);border-radius:10px;"></div>
                <div style="position:absolute;top:20%;left:5%;width:30px;height:2px;background:#8B7D6B;transform:rotate(-20deg);opacity:0.5;"></div>
                <div style="position:absolute;top:60%;right:7%;width:20px;height:2px;background:#8B7D6B;transform:rotate(30deg);opacity:0.5;"></div>
            </div>
            
            <!-- 玩家区域音乐可视化条 -->
            <div id="player-visualizer" style="position:absolute;bottom:2vh;left:10%;width:30px;height:20vh;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;z-index:5;">
                <!-- 可视化条将通过JavaScript动态生成 -->
            </div>
            
            <!-- 玩家手牌区域 -->
            <div id="player-area" style="height:70vh;width:70%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;position:relative;z-index:4;transform:translateX(20%);">
                <div id="player-hand" class="deck player-hand" style="position:relative;width:100%;height:30vh;display:flex;align-items:flex-end;justify-content:center;pointer-events:auto;margin-top:1vh;transform:translateX(var(--player-hand-offset));--card-w:var(--player-card-w);--card-h:var(--player-card-h);"></div>
            </div>
            
           <!-- 卡组选择区域 -->
            <div id="deck-selection-container" style="position:absolute;top:0;left:0;width:100%;height:100%;z-index:100;display:none;"></div>

            <!-- 末日风格装饰元素 -->
            <div style="position:absolute;top:20%;left:5%;width:3%;height:0.15em;background:#8B7D6B;transform:rotate(30deg);opacity:0.5;z-index:1;"></div>
            <div style="position:absolute;top:70%;right:7%;width:2%;height:0.15em;background:#8B7D6B;transform:rotate(-20deg);opacity:0.5;z-index:1;"></div>
            <div style="position:absolute;top:40%;right:10%;width:2.5%;height:2.5%;border:1px solid #bdbcbbff;border-radius:50%;opacity:0.2;z-index:1;"></div>
        </div>
    `;
    private playerHandElement: HTMLElement | null = null;
    private opponentHandElement: HTMLElement | null = null;
    private playerInfoElement: HTMLElement | null = null;
    private opponentInfoElement: HTMLElement | null = null;
    private gameMessageElement: HTMLElement | null = null;
    private debugContentElement: HTMLElement | null = null; // 添加调试信息元素引用
    private playedCardsElement: HTMLElement | null = null; // 统一的已出牌区域
    private playerBuffsElement: HTMLElement | null = null; // 玩家buff显示区域
    private opponentBuffsElement: HTMLElement | null = null; // 对手buff显示区域
    private deckSelectionContainer: HTMLElement | null = null; // 卡组选择容器
    private endTurnButton: HTMLButtonElement | null = null; // 结束回合按钮
    private restartButton: HTMLButtonElement | null = null; // 重启游戏按钮
    private buffInfoToggle: HTMLElement | null = null; // Buff说明切换按钮
    private buffInfoPanel: HTMLElement | null = null; // Buff说明面板
    private opponentCardsThisTurn = 0;
    /** 无尽模式当前面对的层，从 1 开始。 */
    private endlessLayer = 1;
    /** 这一次结算已经结束战斗或推进了层数，调用方应停下后续结算。 */
    private haltSequence = false;
    private volumeToggle: HTMLElement | null = null; // 音量控制切换按钮
    private volumePanel: HTMLElement | null = null; // 音量控制面板
    private musicVisualizer: HTMLElement | null = null; // 音乐可视化条
    private visualizationInterval: number | null = null; // 可视化更新定时器
    private analyser: AnalyserNode | null = null; // 音频分析器
    private audioContext: AudioContext | null = null; // 音频上下文
    // 已出牌记录（包含回合信息）
    private playedCards: Array<{ card: Card, turn: number, player: 'player' | 'opponent' }> = []; // 统一的已出牌记录
    // 记录上一次灾厄之主阶段
    private lastDisasterLordPhase: string | null = null;


    // 游戏状态
    private state: CardGameState = {
        player: {
            id: 'player',
            name: '玩家',
            hp: 30,
            maxHp: 30,
            actionPoints: 3,
            maxActionPoints: 3,
            deck: [],
            hand: [],
            discardPile: [],
            buffs: []
        },
        opponent: {
            id: 'opponent',
            name: '巨石',
            hp: 30,
            maxHp: 30,
            actionPoints: 3,
            maxActionPoints: 3,
            deck: [],
            hand: [],
            discardPile: [],
            buffs: []
        },
        currentPlayer: 'player',
        gamePhase: 'draw',
        turn: 1,
        selectedCard: null,
        message: '游戏开始！抽牌阶段。',
        lastPlayedCard: null,
        playerWon: null,
        usedOnceCards: new Set<string>()
    };
    // 游戏配置
    private config: CardGameConfig;
    // 音频管理器
    protected audioManager: AudioAdapter = AudioManager.getInstance();
    // 原始背景音乐
    private originalBgm: string = "";
    // 玩家选择的卡组
    private selectedPlayerDeck: Record<string, number> | null = null;

    public get selectedDeck(): Record<string, number> | null {
        return this.selectedPlayerDeck;
    }

    private visualizerFrame = 0;
    private disposed = false;
    private paused = false;
    private playingCard = false;
    private nextTimer = 0;
    private timers = new Map<number, { callback: () => void; remaining: number; due: number; handle: number }>();
    private frozenAnimations: Animation[] = [];
    private effectsRoot: HTMLElement | null = null;
    private listeners = new AbortController();
    private experienceListener: ((view: BattleExperience) => void) | null = null;
    private experience: BattleExperience = { turn: 1, phase: 'deck', playerTurn: true, attacked: false, defended: false, endedTurn: false, log: [] };

    public setExperienceListener(listener: (view: BattleExperience) => void): void {
        this.experienceListener = listener;
    }

    private notifyExperience(): void {
        this.experienceListener?.({ ...this.experience, turn: this.state.turn, playerTurn: this.state.currentPlayer === 'player', log: [...this.experience.log] });
    }

    private record(message: string): void {
        this.experience.log = [...this.experience.log.slice(-23), message];
        this.notifyExperience();
    }

    private defer(callback: () => void, ms: number): number {
        const id = ++this.nextTimer;
        this.timers.set(id, { callback, remaining: ms, due: 0, handle: 0 });
        if (!this.paused) this.armTimer(id);
        return id;
    }

    private armTimer(id: number): void {
        const timer = this.timers.get(id)!;
        timer.due = performance.now() + timer.remaining;
        timer.handle = window.setTimeout(() => {
            this.timers.delete(id);
            if (!this.disposed) timer.callback();
        }, timer.remaining);
    }

    private cancelTimer(id: number): void {
        window.clearTimeout(this.timers.get(id)?.handle);
        this.timers.delete(id);
    }

    public setPaused(paused: boolean): void {
        if (this.disposed || paused === this.paused) return;
        this.paused = paused;
        if (paused) {
            const now = performance.now();
            for (const timer of this.timers.values()) {
                window.clearTimeout(timer.handle);
                timer.remaining = Math.max(0, timer.due - now);
            }
            this.frozenAnimations = (this.effectsRoot?.getAnimations?.({ subtree: true }) ?? [])
                .filter((animation) => animation.playState === 'running' || animation.pending);
            for (const animation of this.frozenAnimations) animation.pause();
        } else {
            for (const animation of this.frozenAnimations) animation.play();
            this.frozenAnimations = [];
            for (const id of this.timers.keys()) this.armTimer(id);
        }
    }

    private rememberDeck(deck: Record<string, number>): void {
        const pid = activeProfileId.value;
        if (!pid) return;
        try { updateExperience(pid, { lastDeck: deck }); } catch (e) { console.warn('[deck] Preference could not be saved', e); }
    }

    constructor(onComplete: (gameData: any) => void, private gameConfig?: CardGameConfig, private gameEvents?: Array<any>, private onBack?: () => void) {
        super(onComplete);

        // 在CardGame类的构造函数中，处理player deck配置
        this.config = {
            player: {
                actionPoints: typeof gameConfig?.player?.actionPoints === 'function'
                    ? gameConfig.player.actionPoints()
                    : gameConfig?.player?.actionPoints ?? 3,
                hp: typeof gameConfig?.player?.hp === 'function'
                    ? gameConfig.player.hp()
                    : gameConfig?.player?.hp ?? 30,
                maxHp: typeof gameConfig?.player?.maxHp === 'function'
                    ? gameConfig.player.maxHp()
                    : gameConfig?.player?.maxHp ?? 30,
                deck: typeof gameConfig?.player?.deck === 'function'
                    ? gameConfig.player.deck()
                    : gameConfig?.player?.deck ?? DEFAULT_PLAYER_DECK,
                drawCount: typeof gameConfig?.player?.drawCount === 'function'
                    ? gameConfig.player.drawCount()
                    : gameConfig?.player?.drawCount ?? 2,
                initialDrawCount: typeof gameConfig?.player?.initialDrawCount === 'function'
                    ? gameConfig.player.initialDrawCount()
                    : gameConfig?.player?.initialDrawCount ?? 4
            },
            opponent: {
                actionPoints: typeof gameConfig?.opponent?.actionPoints === 'function'
                    ? gameConfig.opponent.actionPoints()
                    : gameConfig?.opponent?.actionPoints ?? 3,
                hp: typeof gameConfig?.opponent?.hp === 'function'
                    ? gameConfig.opponent.hp()
                    : gameConfig?.opponent?.hp ?? 30,
                maxHp: typeof gameConfig?.opponent?.maxHp === 'function'
                    ? gameConfig.opponent.maxHp()
                    : gameConfig?.opponent?.maxHp ?? 30,
                deck: typeof gameConfig?.opponent?.deck === 'function'
                    ? gameConfig.opponent.deck()
                    : gameConfig?.opponent?.deck ?? DEFAULT_PLAYER_DECK,
                drawCount: typeof gameConfig?.opponent?.drawCount === 'function'
                    ? gameConfig.opponent.drawCount()
                    : gameConfig?.opponent?.drawCount ?? 1,
                initialDrawCount: typeof gameConfig?.opponent?.initialDrawCount === 'function'
                    ? gameConfig.opponent.initialDrawCount()
                    : gameConfig?.opponent?.initialDrawCount ?? 3
            }
        };

        // 初始化游戏状态（但不设置初始化buff，不启动游戏循环）
        // 初始化游戏状态（但不设置初始化buff，不启动游戏循环）
        this.state = {
            player: {
                id: 'player',
                name: this.gameConfig?.player?.name || '玩家',
                hp: typeof this.config.player!.hp === 'function'
                    ? this.config.player!.hp()!
                    : this.config.player!.hp!,
                maxHp: typeof this.config.player!.maxHp === 'function'
                    ? this.config.player!.maxHp()!
                    : this.config.player!.maxHp!,
                actionPoints: typeof this.config.player!.actionPoints === 'function'
                    ? this.config.player!.actionPoints()!
                    : this.config.player!.actionPoints!,
                maxActionPoints: typeof this.config.player!.actionPoints === 'function'
                    ? this.config.player!.actionPoints()!
                    : this.config.player!.actionPoints!,
                deck: GameService.createInitialDeck(
                    typeof this.config.player!.deck === 'function'
                        ? this.config.player!.deck()
                        : this.config.player!.deck,
                    true
                ),
                hand: [],
                discardPile: [],
                buffs: []
            },
            opponent: {
                id: 'opponent',
                name: this.gameConfig?.opponent?.name || '对手',
                hp: typeof this.config.opponent!.hp === 'function'
                    ? this.config.opponent!.hp()!
                    : this.config.opponent!.hp!,
                maxHp: typeof this.config.opponent!.maxHp === 'function'
                    ? this.config.opponent!.maxHp()!
                    : this.config.opponent!.maxHp!,
                actionPoints: typeof this.config.opponent!.actionPoints === 'function'
                    ? this.config.opponent!.actionPoints()!
                    : this.config.opponent!.actionPoints!,
                maxActionPoints: typeof this.config.opponent!.actionPoints === 'function'
                    ? this.config.opponent!.actionPoints()!
                    : this.config.opponent!.actionPoints!,
                deck: GameService.createInitialDeck(
                    typeof this.config.opponent!.deck === 'function'
                        ? this.config.opponent!.deck()
                        : this.config.opponent!.deck,
                    true
                ),
                hand: [],
                discardPile: [],
                buffs: []
            },
            currentPlayer: 'player',
            gamePhase: 'draw',
            turn: 1,
            selectedCard: null,
            message: '游戏开始！抽牌阶段。',
            playerWon: null,
            lastPlayedCard: null,
            usedOnceCards: new Set<string>() // 初始化已使用一次性卡牌集合
        };

        this.setUIElements('score', 'game-over');

        // 设置事件
        if (gameEvents) {
            console.log('[CardGame] 设置游戏事件:', gameEvents);
            this.setEvents(gameEvents);
            console.log('[CardGame] 当前事件数量:', this.events.length);
        } else if (gameConfig && (gameConfig as any).events) {
            console.log('[CardGame] 从gameConfig设置游戏事件:', (gameConfig as any).events);
            this.setEvents((gameConfig as any).events);
            console.log('[CardGame] 当前事件数量:', this.events.length);
        } else {
            console.log('[CardGame] 未找到游戏事件配置');
            console.log('[CardGame] gameConfig内容:', gameConfig);
            console.log('[CardGame] gameEvents内容:', gameEvents);
        }

        // 注意：不在构造函数中调用任何游戏逻辑
    }

    protected init(): void {
        CardService.onDamage = (message) => this.record(message);
        this.effectsRoot = document.getElementById('battlefield')?.closest<HTMLElement>('.battle-host') ?? null;
        this.setupUIElements();
        // 显示卡组选择界面
        this.showDeckSelection();
        // 不要在这里调用gameLoop或任何游戏逻辑
    }
    public start(): void {
        // 调用父类的start方法
        super.start();
        console.log('卡牌游戏开始');
        // 注意：这里不要调用this.gameLoop()，因为游戏循环应该在选卡完成后开始
    }


    private showDeckSelection(): void {
        if (this.deckSelectionContainer) {
            this.deckSelectionContainer.style.display = 'block';

            // 获取选牌配置
            const minDeckSize = this.gameConfig?.deckSelection?.minDeckSize || 5;
            const maxDeckSize = this.gameConfig?.deckSelection?.maxDeckSize || 10;

            // 使用场景配置的卡组或默认卡组
            let initialDeck = DEFAULT_PLAYER_DECK;
            if (this.gameConfig?.player?.deck) {
                if (typeof this.gameConfig.player.deck === 'function') {
                    initialDeck = this.gameConfig.player.deck();
                } else {
                    initialDeck = this.gameConfig.player.deck;
                }
            }

            if (this.gameConfig?.tutorial) {
                const preset = recommendedDeck(initialDeck, minDeckSize, maxDeckSize);
                if (deckSize(preset) >= minDeckSize) {
                    this.selectedPlayerDeck = preset;
                    this.rememberDeck(preset);
                    this.updateGameStateWithSelectedDeck();
                    this.startGame();
                    return;
                }
            }
            const pid = activeProfileId.value;
            const previous = pid ? readExperience(pid).lastDeck : {};
            if (this.gameConfig?.restartDeck) {
                const recalled = fitDeck(initialDeck, this.gameConfig.restartDeck, maxDeckSize);
                if (deckSize(recalled) >= minDeckSize) {
                    this.selectedPlayerDeck = recalled;
                    this.updateGameStateWithSelectedDeck();
                    this.startGame();
                    return;
                }
            }
            new DeckSelection(this.deckSelectionContainer, (selectedDeck) => {
                if (this.paused || this.disposed) return;
                this.selectedPlayerDeck = selectedDeck;
                this.rememberDeck(selectedDeck);
                this.updateGameStateWithSelectedDeck();
                this.startGame();
            }, minDeckSize, maxDeckSize, initialDeck, previous, this.gameConfig?.featuredCards, this.onBack);
        }
    }

    private updateGameStateWithSelectedDeck(): void {
        if (this.selectedPlayerDeck) {
            // 更新玩家卡组
            this.state.player.deck = GameService.createInitialDeck(this.selectedPlayerDeck, true);
            // 重新洗牌以确保使用新的卡组
            PlayerService.shuffleDeck(this.state.player);
        }
    }

    private setupUIElements(): void {
        this.restartButton = document.getElementById('restart-button') as HTMLButtonElement;
        this.endTurnButton = document.getElementById('end-turn-button') as HTMLButtonElement;
        this.playerHandElement = document.getElementById('player-hand');
        this.opponentHandElement = document.getElementById('opponent-hand');
        this.playerInfoElement = document.getElementById('player-info');
        this.opponentInfoElement = document.getElementById('opponent-info');
        this.gameMessageElement = document.getElementById('game-message');
        this.debugContentElement = document.getElementById('debug-content'); // 获取调试信息元素引用
        this.playedCardsElement = document.getElementById('center-played-cards'); // 获取统一的已出牌区域
        this.playerBuffsElement = document.getElementById('player-buffs'); // 获取玩家buff显示区域
        this.opponentBuffsElement = document.getElementById('opponent-buffs'); // 获取对手buff显示区域
        this.deckSelectionContainer = document.getElementById('deck-selection-container'); // 获取卡组选择容器
        // 获取buff说明面板相关元素
        this.buffInfoToggle = document.getElementById('buff-info-toggle');
        this.buffInfoPanel = document.getElementById('buff-info-panel');
        // 获取音量控制面板相关元素
        this.volumeToggle = document.getElementById('volume-toggle');
        this.volumePanel = document.getElementById('volume-panel');
        // Deleted: this.volumePanel = container.querySelector('#volume-panel');
        this.musicVisualizer = document.getElementById('music-visualizer');

        // 初始化音乐可视化条
        this.initializeVisualizer();

        // 设置事件监听器
        this.setupEventListeners();

        // 设置背景图片
        this.setupBackgroundImage();

        // 设置音量控制
        this.setupVolumeControl();
    }


    // 音乐可视化条：读取全局音频的频谱
    private initializeVisualizer(): void {
        const container = this.musicVisualizer;
        if (!container) return;
        container.innerHTML = '';
        const bars: HTMLElement[] = [];
        for (let i = 0; i < 15; i++) {
            const bar = document.createElement('div');
            bar.className = 'cg-visualizer-bar';
            container.appendChild(bar);
            bars.push(bar);
        }
        const analyser = audio.analyser();
        const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
        const reduced = prefersReducedMotion();
        const tick = () => {
            if (!container.isConnected) return;
            if (!this.paused && analyser && data && !reduced) {
                analyser.getByteFrequencyData(data);
                const step = Math.floor(data.length / bars.length);
                bars.forEach((bar, i) => {
                    const v = data[i * step] / 255;
                    bar.style.width = `${20 + v * 80}%`;
                    bar.style.opacity = String(0.4 + v * 0.6);
                });
            }
            this.visualizerFrame = requestAnimationFrame(tick);
        };
        tick();
    }

    // 战斗内音量面板：直接读写全局设置
    private setupVolumeControl(): void {
        const bgmSlider = document.getElementById('bgm-volume-slider') as HTMLInputElement | null;
        const sfxSlider = document.getElementById('sfx-volume-slider') as HTMLInputElement | null;
        const bgmValue = document.getElementById('bgm-volume-value');
        const sfxValue = document.getElementById('sfx-volume-value');
        if (!bgmSlider || !sfxSlider || !bgmValue || !sfxValue) return;
        const sync = () => {
            const bgm = Math.round(settings.value.volume.bgm * 100);
            const sfx = Math.round(settings.value.volume.sfx * 100);
            bgmSlider.value = String(bgm);
            sfxSlider.value = String(sfx);
            bgmValue.textContent = `${bgm}%`;
            sfxValue.textContent = `${sfx}%`;
        };
        sync();
        bgmSlider.addEventListener('input', () => {
            updateVolume({ bgm: Number(bgmSlider.value) / 100 });
            sync();
        });
        sfxSlider.addEventListener('input', () => {
            updateVolume({ sfx: Number(sfxSlider.value) / 100 });
            sync();
        });
    }

    // 设置背景图片
    private setupBackgroundImage(): void {
        const backgroundElement = document.getElementById('card-game-background');
        if (backgroundElement) {
            // 检查游戏配置中是否指定了背景图片
            if (this.gameConfig?.backgroundImage) {
                // 使用配置中指定的背景图片
                this.setBackgroundImage(bgUrl(this.gameConfig.backgroundImage));
            } else {
                // 使用默认背景图片
                this.setBackgroundImage(bgUrl('sc1.1/1-1-0.webp'));
            }
        }
    }

    // 设置游戏背景图片
    public setBackgroundImage(imageUrl: string): void {
        const backgroundElement = document.getElementById('card-game-background');
        if (backgroundElement) {
            backgroundElement.style.backgroundImage = `url('${imageUrl}')`;
        }
    }

    // 更新调试信息显示
    private updateDebugInfo(): void {
        if (this.debugContentElement) {
            const playerDefense = CardService.getPlayerDefense(this.state.player);
            const playerTrueDefense = CardService.getPlayerTrueDefense(this.state.player);
            const opponentDefense = CardService.getPlayerDefense(this.state.opponent);
            const opponentTrueDefense = CardService.getPlayerTrueDefense(this.state.opponent);

            this.debugContentElement.innerHTML = `
                <div>当前回合: ${this.state.turn}</div>
                <div>当前玩家: ${this.state.currentPlayer}</div>
                <div>游戏阶段: ${this.state.gamePhase}</div>
                <div>玩家HP: ${this.state.player.hp}/${this.state.player.maxHp}</div>
                <div>玩家防御: ${playerDefense}</div>
                <div>玩家真防: ${playerTrueDefense}</div>
                <div>玩家行动值: ${this.state.player.actionPoints}/${this.state.player.maxActionPoints}</div>
                <div>巨石HP: ${this.state.opponent.hp}/${this.state.opponent.maxHp}</div>
                <div>巨石防御: ${opponentDefense}</div>
                <div>巨石真防: ${opponentTrueDefense}</div>
                <div>巨石行动值: ${this.state.opponent.actionPoints}/${this.state.opponent.maxActionPoints}</div>
                <div>玩家手牌数: ${this.state.player.hand.length}</div>
                <div>巨石手牌数: ${this.state.opponent.hand.length}</div>
            `;
        }
    }

    protected setupEventListeners(): void {
        if (this.restartButton) {
            this.restartButton.addEventListener('click', () => {
                this.restart();
            });

            // 添加悬停效果
            this.restartButton.addEventListener('mouseenter', () => {
                if (this.restartButton) {
                    this.restartButton.style.background = 'linear-gradient(to bottom, #a00000, #6b0000)';
                    this.restartButton.style.boxShadow = '0 0 15px rgba(212, 175, 55, 0.6)';
                }
            });

            this.restartButton.addEventListener('mouseleave', () => {
                if (this.restartButton) {
                    this.restartButton.style.background = 'linear-gradient(to bottom, #8B0000, #4d0000)';
                    this.restartButton.style.boxShadow = '0 0 10px rgba(212, 175, 55, 0.3)';
                }
            });
        }

        if (this.endTurnButton) {
            this.endTurnButton.addEventListener('click', () => {
                if (this.disposed || this.paused || this.playingCard || this.state.currentPlayer !== 'player' || this.state.gamePhase !== 'main') return;
                console.log('玩家点击结束回合按钮');
                this.endTurn();
            });

            // 添加悬停效果
            this.endTurnButton.addEventListener('mouseenter', () => {
                if (this.endTurnButton) {
                    this.endTurnButton.style.background = 'linear-gradient(to bottom, #7a6a2a, #5a4a0a)';
                    this.endTurnButton.style.boxShadow = '0 0 15px rgba(212, 175, 55, 0.6)';
                }
            });

            this.endTurnButton.addEventListener('mouseleave', () => {
                if (this.endTurnButton) {
                    this.endTurnButton.style.background = 'linear-gradient(to bottom, #5a5a5a, #3a3a3a)';
                    this.endTurnButton.style.boxShadow = '0 0 10px rgba(212, 175, 55, 0.3)';
                }
            });
        }

        // 为玩家手牌区域添加事件监听器
        if (this.playerHandElement) {
            // 添加防抖变量来处理快速鼠标移动
            let handAreaTimeout: number | null = null;
            let isHandOpen = false;

            // 鼠标进入时展开手牌并播放悬停音效
            this.playerHandElement.addEventListener('mouseenter', () => {
                // 清除之前的定时器
                if (handAreaTimeout) {
                    this.cancelTimer(handAreaTimeout);
                    handAreaTimeout = null;
                }

                // 如果手牌已经展开，则直接返回
                if (isHandOpen) return;

                // 标记手牌为展开状态
                isHandOpen = true;

                // 立即展开手牌
                this.playerHandElement!.classList.add('open');

                // 播放悬停音效
                try {
                    if (this.audioManager) {
                        // 获取当前保存的音效音量并应用
                        const savedSfxVolume = localStorage.getItem('sfxVolume');
                        if (savedSfxVolume !== null) {
                            const volume = parseInt(savedSfxVolume);
                            if (!isNaN(volume)) {
                                const clampedVolume = Math.max(0, Math.min(100, volume)) / 100;
                                this.audioManager.setGameVolume(clampedVolume);
                            }
                        }
                        // this.audioManager.playSoundEffect("hover");
                    }
                } catch (e) {
                    console.log("无法播放悬停音效:", e);
                }
            });

            // 鼠标离开时收拢手牌
            this.playerHandElement.addEventListener('mouseleave', () => {
                // 清除之前的定时器
                if (handAreaTimeout) {
                    this.cancelTimer(handAreaTimeout);
                }

                // 设置延迟，让手牌在鼠标离开后稍等一会再收起
                handAreaTimeout = this.defer(() => {
                    // 标记手牌为收起状态
                    isHandOpen = false;

                    this.playerHandElement!.classList.remove('open');
                    // 清除所有悬停效果
                    const peekedCards = this.playerHandElement!.querySelectorAll('.card.peek');
                    peekedCards.forEach(card => {
                        card.classList.remove('peek');
                    });
                    this.playerHandElement!.classList.remove('dim');

                    handAreaTimeout = null;
                }, 300); // 减少延迟到300毫秒以提高响应性
            });
            // 点击空白处取消选中
            document.body.addEventListener('click', (e) => {
                if (this.playerHandElement && !this.playerHandElement.contains(e.target as Node)) {
                    const selectedCards = this.playerHandElement.querySelectorAll('.card.selected');
                    selectedCards.forEach(card => {
                        card.classList.remove('selected');
                    });
                    if (this.playerHandElement) {
                        this.playerHandElement.classList.remove('dim');
                    }
                }
            }, { signal: this.listeners.signal });

            // 为buff说明面板添加事件监听器
            if (this.buffInfoToggle && this.buffInfoPanel) {
                // 确保只添加一次事件监听器
                if (!this.buffInfoToggle.hasAttribute('data-listener-added')) {
                    this.buffInfoToggle.setAttribute('data-listener-added', 'true');

                    // 切换buff说明面板显示/隐藏
                    this.buffInfoToggle.addEventListener('click', () => {
                        const isPanelOpen = this.buffInfoPanel!.style.transform === 'translateX(0px)' ||
                            this.buffInfoPanel!.style.transform === 'translateX(0)';
                        if (isPanelOpen) {
                            // 面板已打开，关闭面板
                            this.buffInfoPanel!.style.transform = 'translateX(-100%)';
                        } else {
                            // 面板已关闭，打开面板
                            this.buffInfoPanel!.style.transform = 'translateX(0)';
                        }
                    });
                }

                // 为buff面板添加关闭按钮事件监听器
                const closeBuffPanelButton = document.getElementById('close-buff-panel');
                if (closeBuffPanelButton && !closeBuffPanelButton.hasAttribute('data-listener-added')) {
                    closeBuffPanelButton.setAttribute('data-listener-added', 'true');

                    closeBuffPanelButton.addEventListener('click', (event) => {
                        event.stopPropagation();
                        this.buffInfoPanel!.style.transform = 'translateX(-100%)';
                    });
                }
            }

            // 获取音量控制相关元素
            if (this.volumeToggle && this.volumePanel) {
                // 确保只添加一次事件监听器
                if (!this.volumeToggle.hasAttribute('data-listener-added')) {
                    this.volumeToggle.setAttribute('data-listener-added', 'true');

                    // 切换音量控制面板显示/隐藏
                    this.volumeToggle.addEventListener('click', () => {
                        const isPanelOpen = this.volumePanel!.style.transform === 'translateX(0px)' ||
                            this.volumePanel!.style.transform === 'translateX(0)';
                        if (isPanelOpen) {
                            // 面板已打开，关闭面板
                            this.volumePanel!.style.transform = 'translateX(-100%)';
                        } else {
                            // 面板已关闭，打开面板
                            this.volumePanel!.style.transform = 'translateX(0)';
                        }
                    });
                }

                // 为音量面板添加关闭按钮事件监听器
                const closeVolumePanelButton = document.getElementById('close-volume-panel');
                if (closeVolumePanelButton && !closeVolumePanelButton.hasAttribute('data-listener-added')) {
                    closeVolumePanelButton.setAttribute('data-listener-added', 'true');

                    closeVolumePanelButton.addEventListener('click', (event) => {
                        event.stopPropagation();
                        this.volumePanel!.style.transform = 'translateX(-100%)';
                    });
                }
            }
        }
    }
    // 更新已出牌区域
    private updatePlayedCards(): void {
        // 更新已出牌区域
        if (this.playedCardsElement) {
            // 清空当前显示的所有卡牌
            this.playedCardsElement.innerHTML = '';

            // 显示所有当前在场上的卡牌（最多显示8张）
            const cardsToShow = this.playedCards.slice(-8); // 取最新的8张牌

            // 如果总牌数超过8张，移除最早的牌
            while (this.playedCards.length > 8) {
                this.playedCards.shift(); // 移除最早出的牌
            }

            // 显示卡牌
            for (const playedCard of cardsToShow) {
                const cardElement = UIManager.createPlayedCardElement(playedCard, this.state.turn);
                this.playedCardsElement.appendChild(cardElement);
            }
        }
    }

    private startGame(): void {
        this.experience.phase = 'play';
        // 确保选卡界面已隐藏
        if (this.deckSelectionContainer) {
            this.deckSelectionContainer.style.display = 'none';
        }

        // 设置初始化buff（在游戏真正开始时设置）
        PlayerService.setInitialBuffs(this.state.player, this.gameConfig?.player?.initialBuffs);
        PlayerService.setInitialBuffs(this.state.opponent, this.gameConfig?.opponent?.initialBuffs);

        // 播放背景音乐
        this.playBackgroundMusic();


        // 初始抽牌
        PlayerService.drawOpeningCards(this.state.player, typeof this.config.player!.initialDrawCount === 'function'
            ? this.config.player!.initialDrawCount()!
            : this.config.player!.initialDrawCount!, this.gameConfig?.tutorial ? ['punch', 'dodge', 'combo'] : this.gameConfig?.featuredCards, this.state.usedOnceCards);
        PlayerService.drawCards(this.state.opponent, typeof this.config.opponent!.initialDrawCount === 'function'
            ? this.config.opponent!.initialDrawCount()!
            : this.config.opponent!.initialDrawCount!, undefined, false, this.state.usedOnceCards);

        // 确保游戏阶段设置为draw
        this.state.gamePhase = 'draw';
        this.state.currentPlayer = 'player';

        this.updateUI();

        // 启动游戏循环
        this.gameLoop();
    }
    // 播放战斗音乐，结束时恢复进入战斗前的音乐
    private playBackgroundMusic(): void {
        this.originalBgm = this.audioManager.getCurrentBgm();
        this.audioManager.updateBackgroundMusic(this.gameConfig?.bgm || "bgm9");
    }

    // 根据灾厄之主阶段更新背景音乐
    private updateDisasterLordBgm(): void {
        try {
            console.log('[DEBUG] 更新灾厄之主背景音乐');
            console.log('[DEBUG] 对手buff:', this.state.opponent.buffs);

            // 检查对手是否为灾厄之主以及其当前阶段
            if (this.state.opponent.buffs.some(buff => buff.id === 'disaster_lord_phase1')) {
                // 第一阶段音乐
                const phase1Bgm = this.gameConfig?.disasterLordBgm?.phase1 || "zaiezhizhu";
                console.log("播放灾厄之主第一阶段背景音乐:", phase1Bgm);
                this.audioManager.updateBackgroundMusic(phase1Bgm);
            } else if (this.state.opponent.buffs.some(buff => buff.id === 'disaster_lord_phase2')) {
                // 第二阶段音乐
                const phase2Bgm = this.gameConfig?.disasterLordBgm?.phase2 || "zaiezhizhu_phase2";
                console.log("播放灾厄之主第二阶段背景音乐:", phase2Bgm);
                this.audioManager.updateBackgroundMusic(phase2Bgm);
            } else if (this.state.opponent.buffs.some(buff => buff.id === 'disaster_lord_phase3')) {
                // 第三阶段音乐
                const phase3Bgm = this.gameConfig?.disasterLordBgm?.phase3 || "zaiezhizhu_phase3";
                console.log("播放灾厄之主第三阶段背景音乐:", phase3Bgm);
                this.audioManager.updateBackgroundMusic(phase3Bgm);
            } else {
                console.log("对手不是灾厄之主或未找到对应阶段");
            }
        } catch (error) {
            console.error("更新灾厄之主背景音乐时出错:", error);
        }
    }

    private stopBackgroundMusic(): void {
        try {
            if (this.audioManager) {
                // 恢复原始背景音乐
                if (this.originalBgm && this.originalBgm !== "") {
                    console.log("恢复原始背景音乐:", this.originalBgm);
                    this.audioManager.updateBackgroundMusic(this.originalBgm);
                } else {
                    console.log("没有原始背景音乐或原始背景音乐为空，播放默认背景音乐 bgm1");
                    this.audioManager.updateBackgroundMusic("bgm1");
                }
            }
        } catch (error) {
            console.error("恢复背景音乐时出错:", error);
        }
    }
    // 玩家回合
    private playerTurn(): void {
        console.log('玩家回合，当前玩家:', this.state.currentPlayer);
        if (this.state.currentPlayer !== 'player') return;

        console.log('玩家游戏阶段:', this.state.gamePhase);
        switch (this.state.gamePhase) {
            case 'draw':
                console.log('玩家抽牌阶段');
                // 处理灾厄之主的牌组轮换
                BuffService.processDisasterLordTurnStart(this.state.opponent, this.state.turn);
                // 在抽牌阶段开始时处理玩家的buff效果
                PlayerService.processBuffs(this.state.player, this.state.opponent, (message) => {
                    this.state.message += message;
                }, this.state.lastPlayedCard);
                // 检查游戏是否结束
                this.checkGameOver();
                if (this.stopped()) return;
                // 处理玩家的delay_attack buff
                this.processDelayAttackBuff(this.state.player, this.state.opponent);
                // 处理玩家的conduction buff
                this.processConductionBuff(this.state.player);
                // 检查游戏是否结束
                this.checkGameOver();
                if (this.stopped()) return;
                // 在抽牌阶段开始时清除上一回合的防御
                console.log('[DEBUG] 玩家抽牌阶段开始，清除上一回合的防御');
                this.clearTemporaryDefense(this.state.player);
                PlayerService.drawCards(this.state.player, typeof this.config.player!.drawCount === 'function'
                    ? this.config.player!.drawCount()!
                    : this.config.player!.drawCount!, undefined, false, this.state.usedOnceCards);
                this.state.gamePhase = 'main';
                this.state.message = '你的回合，选择一张卡牌使用';
                this.updateUI();
                // 重启游戏循环以确保UI更新
                this.gameLoop();
                break;
            case 'main':
                // 等待玩家操作
                console.log('等待玩家操作');
                this.updateUI();
                break;
            case 'battle':
                // 处理战斗逻辑
                break;
        }
    }

    // 巨石回合
    private opponentTurn(): void {
        if (this.state.gamePhase === 'draw') this.opponentCardsThisTurn = 0;
        console.log(`${this.state.opponent.name}回合开始:`, this.state.currentPlayer);
        if (this.state.currentPlayer !== 'opponent') {
            console.log(`当前不是${this.state.opponent.name}回合，返回`);
            return;
        }

        console.log(`${this.state.opponent.name}游戏阶段:`, this.state.gamePhase);
        switch (this.state.gamePhase) {
            case 'draw':
                console.log(`${this.state.opponent.name}抽牌阶段`);
                console.log('[DEBUG] 调用处理灾厄之主牌组轮换');
                BuffService.processDisasterLordTurnStart(this.state.opponent, this.state.turn);
                // 在抽牌阶段开始时处理对手的buff效果
                PlayerService.processBuffs(this.state.opponent, this.state.player, (message) => {
                    this.state.message += message;
                }, this.state.lastPlayedCard);
                // 检查游戏是否结束
                this.checkGameOver();
                if (this.stopped()) return;
                // 处理对方的delay_attack buff
                this.processDelayAttackBuff(this.state.opponent, this.state.player);
                // 处理对方的conduction buff
                this.processConductionBuff(this.state.opponent);
                // 检查游戏是否结束
                this.checkGameOver();
                if (this.stopped()) return;
                // 在抽牌阶段开始时清除上一回合的防御
                console.log(`[DEBUG] ${this.state.opponent.name}抽牌阶段开始，清除上一回合的防御`);
                this.clearTemporaryDefense(this.state.opponent);
                PlayerService.drawCards(this.state.opponent, typeof this.config.opponent!.drawCount === 'function'
                    ? this.config.opponent!.drawCount()!
                    : this.config.opponent!.drawCount!, undefined, false, this.state.usedOnceCards);
                this.state.gamePhase = 'main';
                this.state.message = `${this.state.opponent.name}回合`;
                this.updateUI();
                // 继续处理main阶段
                this.opponentTurn();
                break;
            case 'main':
                console.log(`${this.state.opponent.name}主要阶段，准备出牌`);
                this.updateUI();
                // 添加一个小延迟，让玩家看到消息变化
                this.defer(() => {
                    console.log(`调用${this.state.opponent.name}出牌逻辑`);
                    this.opponentPlayCard();
                }, 1000);
                break;
        }
    }

    // 巨石出牌逻辑
    private opponentPlayCard(): void {
        console.log(`${this.state.opponent.name}尝试出牌`);
        console.log(`${this.state.opponent.name}手牌:`, this.state.opponent.hand);
        console.log(`${this.state.opponent.name}行动值:`, this.state.opponent.actionPoints);
        console.log(`${this.state.opponent.name}血量:`, this.state.opponent.hp, '/', this.state.opponent.maxHp);
        console.log('玩家血量:', this.state.player.hp, '/', this.state.player.maxHp);

        // 检查游戏是否已经结束
        this.checkGameOver();
        if (this.stopped()) return;
        
        // 检查ban效果 - 如果对手被禁言，则不能出牌
        if (BuffService.isBanned(this.state.opponent)) {
            this.state.message = `${this.state.opponent.name} 被禁言，本回合无法出牌`;
            this.updateUI();
            // 直接结束对手回合
            this.defer(() => {
                this.endTurn();
            }, 1000);
            return;
        }

        // 更新调试信息
        this.updateDebugInfo();

        // 获取所有能使用的卡牌
        let playableCards = this.state.opponent.hand.filter(card => (card.cost?.action || 0) <= this.state.opponent.actionPoints);
        console.log('可用卡牌:', playableCards);

        // 在调试信息中显示可用卡牌
        if (this.debugContentElement) {
            const playableCardsInfo = playableCards.map(card =>
                `${card.name}(优先级:${card.priority},消耗:${card.cost?.action || 0})`
            ).join(', ') || '无';
            this.debugContentElement.innerHTML += `<div>巨石可用卡牌: ${playableCardsInfo}</div>`;
            this.debugContentElement.innerHTML += `<div>巨石当前行动点: ${this.state.opponent.actionPoints}</div>`;
        }

        if (playableCards.length > 0) {
            // 根据血量情况调整策略
            const opponentHpRatio = this.state.opponent.hp / this.state.opponent.maxHp;
            const playerHpRatio = this.state.player.hp / this.state.player.maxHp;

            // 在调试信息中显示血量比例
            if (this.debugContentElement) {
                this.debugContentElement.innerHTML += `<div>巨石血量比例: ${opponentHpRatio.toFixed(2)}, 玩家血量比例: ${playerHpRatio.toFixed(2)}</div>`;
            }

            // 过滤掉不必要的治疗卡牌（当巨石血量已经很高时）
            if (opponentHpRatio > 0.9) {
                // 当血量超过90%时，过滤掉治疗类卡牌
                playableCards = playableCards.filter(card => {
                    // 检查是否有治疗效果
                    const hasHealEffect = card.effect.some(effect => effect.id === 'do_health');
                    return !hasHealEffect;
                });

                // 如果过滤后没有卡牌了，则恢复所有卡牌
                if (playableCards.length === 0) {
                    playableCards = this.state.opponent.hand.filter(card => (card.cost?.action || 0) <= this.state.opponent.actionPoints);
                }

                console.log('过滤治疗卡牌后:', playableCards);
                if (this.debugContentElement) {
                    const filteredCardsInfo = playableCards.map(card =>
                        `${card.name}(优先级:${card.priority},消耗:${card.cost?.action || 0})`
                    ).join(', ') || '无';
                    this.debugContentElement.innerHTML += `<div>过滤治疗卡牌后: ${filteredCardsInfo}</div>`;
                }
            }

            // 如果巨石血量较低，过滤掉会消耗自己血量的卡牌，除非能一次性击败玩家
            if (opponentHpRatio < 0.5) {
                playableCards = playableCards.filter(card => {
                    // 检查卡牌是否会对自身造成伤害
                    const selfDamageEffects = card.effect.filter(effect =>
                        effect.id === 'do_attack' && effect.target === 'self');

                    // 如果没有对自身伤害的效果，保留这张卡牌
                    if (selfDamageEffects.length === 0) {
                        return true;
                    }

                    // 如果有对自身伤害的效果，计算总伤害
                    const selfDamage = selfDamageEffects.reduce((sum, effect) => sum + (effect.duration || 0), 0);

                    // 检查是否能一次性击败玩家
                    const totalPlayerDamage = this.state.player.hp;

                    // 如果对手当前血量减去自伤后仍然能击败玩家，则保留这张卡牌
                    if (this.state.opponent.hp - selfDamage > 0 &&
                        card.effect.some(effect =>
                            effect.id === 'do_attack' &&
                            effect.target === 'other' &&
                            (effect.duration || 0) >= totalPlayerDamage)) {
                        return true;
                    }

                    // 如果会造成自伤且不能一次性击败玩家，则过滤掉这张卡牌
                    return false;
                });

                // 如果过滤后没有卡牌了，则恢复所有卡牌
                if (playableCards.length === 0) {
                    playableCards = this.state.opponent.hand.filter(card => (card.cost?.action || 0) <= this.state.opponent.actionPoints);
                }

                console.log('过滤自伤卡牌后:', playableCards);
                if (this.debugContentElement) {
                    const filteredCardsInfo = playableCards.map(card =>
                        `${card.name}(优先级:${card.priority},消耗:${card.cost?.action || 0})`
                    ).join(', ') || '无';
                    this.debugContentElement.innerHTML += `<div>过滤自伤卡牌后: ${filteredCardsInfo}</div>`;
                }
            }

            // 按优先级排序，但根据血量情况调整策略
            playableCards.sort((a, b) => {
                // 确保比较的卡牌有效
                if (!a || !b) return 0;

                // 如果手牌中有林鬼，则优先使用林鬼
                const hasForestGhoulA = a.id === "forest_ghoul";
                const hasForestGhoulB = b.id === "forest_ghoul";

                if (hasForestGhoulA && !hasForestGhoulB) {
                    return -1; // a优先
                }
                if (hasForestGhoulB && !hasForestGhoulA) {
                    return 1; // b优先
                }

                // 如果巨石血量较高(>70%)且玩家血量较低(<50%)，更倾向于使用攻击牌
                if (opponentHpRatio > 0.7 && playerHpRatio < 0.5) {
                    // 计算攻击效果
                    const aHasAttack = a.effect.some(e => e.id === 'do_attack' || e.id === 'do_true_attack');
                    const bHasAttack = b.effect.some(e => e.id === 'do_attack' || e.id === 'do_true_attack');

                    if (aHasAttack && !bHasAttack) {
                        return -1; // a优先
                    }
                    if (bHasAttack && !aHasAttack) {
                        return 1; // b优先
                    }
                }

                // 如果巨石血量偏低(<45%)，更倾向于使用防御和治疗牌
                if (opponentHpRatio < 0.45) {
                    // 优先考虑防御和治疗类型卡牌
                    const aIsDefensive = a.effect.some(e =>
                        e.id === 'do_defence' || e.id === 'do_true_defence' || e.id === 'do_health');
                    const bIsDefensive = b.effect.some(e =>
                        e.id === 'do_defence' || e.id === 'do_true_defence' || e.id === 'do_health');

                    if (aIsDefensive && !bIsDefensive) {
                        return -1; // a优先
                    }
                    if (bIsDefensive && !aIsDefensive) {
                        return 1; // b优先
                    }
                }

                // 默认情况下按优先级排序
                if (b.priority !== a.priority) {
                    return b.priority - a.priority; // 优先级高的排在前面
                }
                // 优先级相同时随机排序
                return Math.random() - 0.5;
            });
            // 选择第一张卡牌
            const card = playableCards[0];

            // 添加卡牌有效性检查
            if (!card || !card.id) {
                console.error('AI选择了无效卡牌:', card);
                // 没有可用卡牌，直接结束回合
                this.defer(() => {
                    console.log('AI选择无效卡牌，结束回合');
                    this.endTurn();
                }, 1500);
                return;
            }

            console.log('巨石选择卡牌:', card);

            // 在调试信息中显示选择的卡牌
            if (this.debugContentElement) {
                this.debugContentElement.innerHTML += `<div>巨石选择: ${card.name}(优先级:${card.priority},消耗:${card.cost?.action || 0})</div>`;
            }

            // 为对手卡牌添加sourceElement属性，确保动画能正常工作
            if (this.opponentHandElement) {
                const allCards = this.opponentHandElement.querySelectorAll('.card');
                // 查找匹配的卡牌元素
                for (let i = 0; i < allCards.length; i++) {
                    const cardElement = allCards[i] as HTMLElement;
                    if (cardElement.dataset.cardName === card.name) {
                        // 添加sourceElement属性
                        const cardWithElement = card as Card & { sourceElement: HTMLElement };
                        cardWithElement.sourceElement = cardElement;
                        break;
                    }
                }
            }

            this.playCard(this.state.opponent, card);
        } else {
            console.log('巨石没有可用卡牌');
            // 在调试信息中显示没有可用卡牌
            if (this.debugContentElement) {
                this.debugContentElement.innerHTML += `<div>巨石没有可用卡牌，将结束回合</div>`;
            }
            // 没有可用卡牌，直接结束回合
            this.defer(() => {
                console.log('巨石没有可用卡牌，结束回合');
                this.endTurn();
            }, 1500);
        }
    }

    // 处理delay_attack buff
    private processDelayAttackBuff(player: Player, opponent: Player): void {
        // 查找delay_attack buff
        const delayAttackBuffs = player.buffs.filter(buff => buff.id === 'delay_attack');
        if (delayAttackBuffs.length > 0) {
            // 计算总伤害
            let totalDamage = 0;
            for (const buff of delayAttackBuffs) {
                totalDamage += buff.duration || 0;
            }

            // 应用总伤害
            if (totalDamage > 0) {
                CardService.applyDamage(opponent, totalDamage, false, player, opponent);
                this.state.message += `\n${player.name}的延迟攻击造成${totalDamage}点伤害`;
                // 检查游戏是否结束。是否停下由外层回合处理。
                this.checkGameOver();
            }

            // 移除所有delay_attack buff
            player.buffs = player.buffs.filter(buff => buff.id !== 'delay_attack');
        }
    }

    // 处理conduction buff
    private processConductionBuff(player: Player): void {
        // 查找conduction buff
        const conductionBuffs = player.buffs.filter(buff => buff.id === 'conduction');
        if (conductionBuffs.length > 0) {
            // conduction效果在回合结束时移除，不需要额外处理
            // 只需移除所有conduction buff
            player.buffs = player.buffs.filter(buff => buff.id !== 'conduction');
            if (conductionBuffs.length > 0) {
                console.log(`[DEBUG] 移除${player.name}的传导效果`);
            }
        }
    }

    // 处理真防效果：拥有真防时对对手造成1点伤害
    private processTrueDefenseEffect(player: Player, opponent: Player): void {
        // 检查玩家是否拥有真防
        const trueDefense = CardService.getPlayerTrueDefense(player);
        if (trueDefense > 0) {
            // 对对手造成1点伤害
            opponent.hp -= 1;
            this.state.message += `\n${player.name}的真防对${opponent.name}造成1点伤害`;
            console.log(`[DEBUG] ${player.name}拥有${trueDefense}点真防，对${opponent.name}造成1点伤害`);

            // 检查恶魂效果
            BuffService.checkGhastEffect(opponent, player);
            // 检查国王效果
            BuffService.checkKingEffect(opponent, player);
            // 检查灾厄之主阶段转换
            BuffService.checkDisasterLordPhase(opponent, player);
        }
    }

    // 使用卡牌
    private async playCard(player: Player, card: Card): Promise<void> {
        if (this.disposed || this.paused || this.playingCard || this.state.gamePhase === 'gameover') return;
        console.log(`${player.name} 使用卡牌:`, card);

        // 添加卡牌有效性检查
        if (!card) {
            console.error('尝试使用无效卡牌:', card);
            this.state.message = `使用卡牌时出错`;
            this.updateUI();
            return;
        }

        if (!card.id) {
            console.error('卡牌缺少ID:', card);
            this.state.message = `卡牌数据不完整`;
            this.updateUI();
            return;
        }

        // 检查ban效果 - 如果玩家被禁言，则不能出牌
        if (player.id === 'player' && BuffService.isBanned(player)) {
            this.state.message = `${player.name} 被禁言，本回合无法出牌`;
            this.updateUI();
            return;
        }

        // 在调试信息中显示使用卡牌的信息
        if (this.debugContentElement) {
            this.debugContentElement.innerHTML += `<div>${player.name}使用卡牌: ${card.name}</div>`;
        }

        if (player.actionPoints < (card.cost?.action || 0)) {
            this.state.message = `${player.name} 行动值不足，无法使用 ${card.name}`;
            this.updateUI();
            return;
        }

        // 执行出牌动画
        this.playingCard = true;
        if ((card as Card & { sourceElement?: HTMLElement }).sourceElement) {
            try {
                await UIManager.playCardAnimation((card as Card & { sourceElement: HTMLElement }).sourceElement);
            } catch (e) {
                console.warn('出牌动画执行失败:', e);
            }
        }

        if (this.paused && !this.disposed) {
            this.defer(() => this.resolveCard(player, card), 0);
            return;
        }
        this.resolveCard(player, card);
    }

    private resolveCard(player: Player, card: Card): void {
        if (this.disposed || this.state.gamePhase === 'gameover') { this.playingCard = false; return; }
        // 记录上一张使用的卡牌，用于shadow buff
        this.state.lastPlayedCard = { ...card };

        // 如果卡牌是一次性使用的，则将其添加到已使用集合中
        if (card.useOnce) {
            this.state.usedOnceCards.add(card.id);
        }

        // 保存卡牌索引用于后续处理
        const cardIndex = player.hand.findIndex(c => c && c.id === card.id);

        // 检查是否为影子牌，如果是则创建替换后的卡牌用于使用
        let actualCard = card; // 保存实际使用的卡牌
        if (card.id === 'shadow_card') {
            // 查找玩家上一张打出的手牌
            const playerLastCard = this.playedCards
                .filter(playedCard => playedCard.player === player.id)
                .slice(-1)[0];

            if (playerLastCard) {
                // 创建一个替换后的影子牌副本用于使用，不修改手牌中的原始卡牌
                actualCard = { ...playerLastCard.card, id: card.id };
                console.log(`[DEBUG] 影子牌替换为玩家上一张打出的手牌: ${actualCard.name}`);
            }
        }

        // 在出牌动画结束后播放音效
        try {
            // 获取当前保存的音效音量并应用
            const savedSfxVolume = localStorage.getItem('sfxVolume');
            if (savedSfxVolume !== null) {
                const volume = parseInt(savedSfxVolume);
                if (!isNaN(volume)) {
                    const clampedVolume = Math.max(0, Math.min(100, volume)) / 100;
                    if (this.audioManager) {
                        this.audioManager.setGameVolume(clampedVolume);
                    }
                }
            }

            if (this.audioManager) {
                this.audioManager.playSoundEffect("card_play");
            }
        } catch (e) {
            console.log("无法播放出牌音效:", e);
        }


        // 消耗行动值
        player.actionPoints -= (card.cost?.action || 0);

        // 执行卡牌效果
        console.log(`[DEBUG] 执行卡牌效果前，已使用一次性卡牌:`, Array.from(this.state.usedOnceCards));
        CardService.executeCardEffects(player, actualCard, player.id === 'player' ? this.state.opponent : this.state.player, (message) => {
            this.state.message = message;
        }, this.state.lastPlayedCard, this.state.usedOnceCards);
        if (player.id === 'player') {
            if (card.effect.some((effect) => effect.id === 'do_attack' && effect.target === 'other')) this.experience.attacked = true;
            if (card.effect.some((effect) => effect.id === 'do_defence')) this.experience.defended = true;
        }
        this.record(`${player.name} · ${card.name} · ${tr('消耗行动', 'AP cost')} ${card.cost?.action ?? 0}`);
        this.playingCard = false;

        // 从手牌中移除卡牌并放入弃牌堆
        if (cardIndex !== -1) {
            const [removedCard] = player.hand.splice(cardIndex, 1);
            player.discardPile.push(removedCard);
            // 将实际使用的卡牌添加到已出牌区域
            this.playedCards.push({
                card: { ...actualCard },
                turn: this.state.turn,
                player: player.id as 'player' | 'opponent'
            });

            // 如果卡牌是一次性使用的，则将其添加到已使用集合中
            if (card.useOnce) {
                console.log(`[DEBUG] 添加一次性卡牌到已使用集合: ${card.name}(${card.id})`);
                console.log(`[DEBUG] 添加前已使用集合:`, Array.from(this.state.usedOnceCards));
                this.state.usedOnceCards.add(card.id);
                console.log(`[DEBUG] 添加后已使用集合:`, Array.from(this.state.usedOnceCards));
            } else {
                console.log(`[DEBUG] 使用的卡牌不是一次性卡牌: ${card.name}(${card.id})`);
            }
        }

        // 触发所有符合条件的事件
        const gameData: CardGameEventData = this.getGameData();
        if (player.id === 'player') {
            gameData.player.lastPlayedCard = card.id;
            console.log('[CardGame] 玩家出牌，检查触发事件，当前游戏数据:', gameData);
            this.triggerEvents('player_play_card', gameData);
        } else {
            gameData.opponent.lastPlayedCard = card.id;
            console.log('[CardGame] 对手出牌，检查触发事件，当前游戏数据:', gameData);
            this.triggerEvents('opponent_play_card', gameData);
        }

        // 更新UI
        this.updateUI();

        // 检查游戏是否结束
        this.checkGameOver();

        if (this.stopped()) return;
        // 如果是玩家出牌
        if (player.id === 'player') {
            console.log('玩家使用卡牌完毕，等待玩家进行其他操作或结束回合');
            // 玩家出牌后继续保持在main阶段，等待玩家进行其他操作
            this.state.gamePhase = 'main';
        }
        // 如果是巨石出牌
        else if (player.id === 'opponent') {
            console.log('巨石使用卡牌完毕，检查是否继续出牌');

            // 检查是否还有可用的卡牌并且还有行动点数
            const remainingPlayableCards = this.state.opponent.hand.filter(c => (c.cost?.action || 0) <= this.state.opponent.actionPoints);
            this.opponentCardsThisTurn += 1;
            const pressing = remainingPlayableCards.some((c) => c.effect.some((e) => {
                const strike = e.id === 'do_attack' || e.id === 'do_true_attack';
                return strike && ((e.duration || 0) >= this.state.player.hp || (c.priority ?? 0) >= 14);
            }));
            if (remainingPlayableCards.length > 0 && this.state.opponent.actionPoints > 0 && this.opponentCardsThisTurn < 2 && pressing) {
                console.log('巨石还有可用卡牌，0.5秒后继续出牌'); // 缩短延迟时间
                if (this.debugContentElement) {
                    this.debugContentElement.innerHTML += `<div>巨石还有${remainingPlayableCards.length}张可用卡牌，继续出牌</div>`;
                }
                // 缩短延迟时间
                this.defer(() => {
                    this.opponentPlayCard();
                }, 500);
            } else {
                console.log('巨石没有更多可用卡牌或行动点数，0.75秒后结束回合'); // 缩短延迟时间
                if (this.debugContentElement) {
                    this.debugContentElement.innerHTML += `<div>巨石结束回合</div>`;
                }
                // 缩短延迟时间
                this.defer(() => {
                    this.endTurn();
                }, 750);
            }
        }
    }


    // 通用音效播放方法
    private playSoundEffect(soundName: string, volume: number = 1.0): void {
        // 如果有音频管理器，使用它来播放音效
        if (this.audioManager && this.audioManager.playSoundEffect) {
            try {
                // 如果音频管理器支持设置音效音量，则设置
                if (this.audioManager.setSoundEffectVolume) {
                    this.audioManager.setSoundEffectVolume(volume);
                }
                this.audioManager.playSoundEffect(soundName);
                return;
            } catch (e) {
                console.warn('使用音频管理器播放音效失败:', e);
            }
        }

        // 如果没有音频管理器或调用失败，尝试直接播放
        console.log(`播放音效: ${soundName} (音量: ${volume})`);

        // 这里可以添加直接播放音频文件的代码
        // 例如创建一个新的Audio对象并播放
        /*
        try {
            const sound = new Audio(`../../assets/sfx/${soundName}.mp3`);
            sound.volume = volume;
            sound.play().catch(e => console.warn('播放音效失败:', e));
        } catch (e) {
            console.warn('直接播放音效失败:', e);
        }
        */
    }

    // 结束回合
    private endTurn(): void {
        if (this.disposed || this.paused || this.state.gamePhase === 'gameover') return;
        if (this.state.currentPlayer === 'player') this.experience.endedTurn = true;
        console.log('结束回合，当前玩家:', this.state.currentPlayer);

        // 在回合结束时处理灾厄之主效果
        BuffService.processDisasterLordEndTurn(this.state.player);
        BuffService.processDisasterLordEndTurn(this.state.opponent);

        // 在回合结束时处理真防效果
        if (this.state.currentPlayer === 'player') {
            // 玩家回合结束时检查玩家是否拥有真防，如果有则对巨石造成1点伤害
            this.processTrueDefenseEffect(this.state.player, this.state.opponent);
        } else {
            // 巨石回合结束时检查巨石是否拥有真防，如果有则对玩家造成1点伤害
            this.processTrueDefenseEffect(this.state.opponent, this.state.player);
        }
        this.checkGameOver();
        if (this.stopped()) return;

        // 触发所有符合条件的事件
        const gameData: CardGameEventData = this.getGameData();
        console.log('[CardGame] 回合结束，检查触发事件，当前游戏数据:', gameData);
        this.triggerEvents('turn_end', gameData);

        if (this.state.currentPlayer === 'player') {
            // 在增加行动点之前，检查是否需要清零（灾厄之主第二、三阶段）
            if (BuffService.isDisasterLordPhase2(this.state.opponent) || BuffService.isDisasterLordPhase3(this.state.opponent)) {
                this.state.player.actionPoints = 0;
            }
            // 玩家回合结束时增加玩家行动值
            this.state.player.actionPoints += typeof this.config.player?.actionPoints == 'function' ? this.config.player.actionPoints() : (this.config.player?.actionPoints ?? 0);
            this.state.currentPlayer = 'opponent';
            this.state.gamePhase = 'draw';
            this.state.message = `${this.state.opponent.name}回合`;
            console.log(`切换到${this.state.opponent.name}回合`);

            // 重启游戏循环以处理巨石回合
            this.gameLoop();
        } else {
            // 巨石回合结束时增加巨石行动值
            this.state.opponent.actionPoints += typeof this.config.opponent?.actionPoints == 'function' ? this.config.opponent.actionPoints() : (this.config.opponent?.actionPoints ?? 0);

            // 检查灾厄之主阶段转换
            const initialPhase = this.getDisasterLordPhase(this.state.opponent);
            BuffService.checkDisasterLordPhase(this.state.opponent, this.state.player);
            const newPhase = this.getDisasterLordPhase(this.state.opponent);

            // 如果灾厄之主阶段发生变化，更新背景音乐并显示过渡效果
            if (initialPhase !== newPhase && newPhase !== null) {
                console.log(`灾厄之主阶段从 ${initialPhase} 转换到 ${newPhase}`);
                this.showDisasterLordPhaseTransition(newPhase);
            }

            this.state.currentPlayer = 'player';
            this.state.gamePhase = 'draw';
            this.state.turn++;
            this.state.message = '你的回合，抽牌阶段';
            console.log('切换到玩家回合');

            // 重启游戏循环以处理玩家回合
            this.gameLoop();
        }

        // 在调试信息中显示回合切换
        if (this.debugContentElement) {
            this.debugContentElement.innerHTML += `<div>回合切换到: ${this.state.currentPlayer}</div>`;
        }

        this.updateUI();
    }

    // 应用灾厄之主战斗压迫感滤镜
    private applyDisasterLordFilter(): void {
        // 移除已存在的滤镜
        this.removeDisasterLordFilter();

        // 创建滤镜元素
        const filterOverlay = document.createElement('div');
        filterOverlay.id = 'disaster-lord-filter';
        filterOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.3);
            pointer-events: none;
            z-index: 9998;
            transition: all 0.5s ease-in-out;
        `;

        this.effectsRoot?.appendChild(filterOverlay);

        console.log('[DEBUG] 应用灾厄之主静态压迫感滤镜');

        // 记录阶段开始时间
        const phaseStartTime = Date.now();
        const currentPhase = this.getDisasterLordPhase(this.state.opponent);

        // 根据当前阶段设置定时器
        switch (currentPhase) {
            case 'phase1':
                // 第一阶段40秒后闪白并应用第三阶段效果
                this.defer(() => {
                    // 检查是否仍在第一阶段，避免在阶段已经转换后还触发效果
                    const currentPhaseCheck = this.getDisasterLordPhase(this.state.opponent);
                    if (currentPhaseCheck === 'phase1') {
                        this.flashWhiteAndApplyPhase3Effect();
                    } else {
                        // 如果已经进入下一阶段，直接应用相应阶段的效果
                        this.applyPhaseEffectForCurrentState();
                    }
                }, 38000);
                break;
            case 'phase2':
                // 第二阶段12秒后闪白并应用第三阶段效果
                this.defer(() => {
                    // 检查是否仍在第二阶段，避免在阶段已经转换后还触发效果
                    const currentPhaseCheck = this.getDisasterLordPhase(this.state.opponent);
                    if (currentPhaseCheck === 'phase2') {
                        this.flashWhiteAndApplyPhase3Effect();
                    } else {
                        // 如果已经进入下一阶段，直接应用相应阶段的效果
                        this.applyPhaseEffectForCurrentState();
                    }
                }, 14000);
                break;
            case 'phase3':
                // 第三阶段提高亮度
                this.defer(() => {
                    // 检查是否仍在第三阶段
                    const currentPhaseCheck = this.getDisasterLordPhase(this.state.opponent);
                    if (currentPhaseCheck === 'phase3') {
                        this.increaseBrightness();
                    }
                }, 1000);
                break;
        }
    }

    // 根据当前阶段应用相应的效果
    private applyPhaseEffectForCurrentState(): void {
        const currentPhase = this.getDisasterLordPhase(this.state.opponent);
        switch (currentPhase) {
            case 'phase2':
                // 应用第二阶段效果
                // 这里可以添加第二阶段需要的特殊效果
                console.log('[DEBUG] 直接应用第二阶段效果');
                break;
            case 'phase3':
                // 直接应用第三阶段效果
                this.defer(() => {
                    this.applyPhase3Effect();
                }, 100);
                console.log('[DEBUG] 直接应用第三阶段效果');
                break;
            default:
                console.log('[DEBUG] 当前阶段无需特殊处理');
                break;
        }
    }

    // 移除灾厄之主战斗压迫感滤镜
    private removeDisasterLordFilter(): void {
        const filterOverlay = document.getElementById('disaster-lord-filter');
        const flashOverlay = document.getElementById('disaster-lord-flash');
        const phase3Filter = document.getElementById('disaster-lord-filter-phase3');

        if (filterOverlay && filterOverlay.parentNode) {
            filterOverlay.parentNode.removeChild(filterOverlay);
        }

        if (flashOverlay && flashOverlay.parentNode) {
            flashOverlay.parentNode.removeChild(flashOverlay);
        }

        if (phase3Filter && phase3Filter.parentNode) {
            phase3Filter.parentNode.removeChild(phase3Filter);
        }

        console.log('[DEBUG] 移除灾厄之主滤镜');
    }

    // 闪白并移除滤镜
    private flashWhiteAndRemoveFilter(): void {
        // 创建闪白效果元素
        const flashOverlay = document.createElement('div');
        flashOverlay.id = 'disaster-lord-flash';
        flashOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: #fff;
            z-index: 10000;
            opacity: 0;
            pointer-events: none;
        `;

        this.effectsRoot?.appendChild(flashOverlay);

        // 执行闪白动画
        this.defer(() => {
            flashOverlay.style.transition = 'opacity 0.5s ease-in-out';
            flashOverlay.style.opacity = '1';

            this.defer(() => {
                flashOverlay.style.opacity = '0';

                this.defer(() => {
                    if (flashOverlay.parentNode) {
                        flashOverlay.parentNode.removeChild(flashOverlay);
                    }
                    this.removeDisasterLordFilter();
                }, 500);
            }, 1000);
        }, 100);
    }

    // 闪白并应用第三阶段效果
    private flashWhiteAndApplyPhase3Effect(): void {
        // 创建闪白效果元素
        const flashOverlay = document.createElement('div');
        flashOverlay.id = 'disaster-lord-flash';
        flashOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: #fff;
            z-index: 10000;
            opacity: 0;
            pointer-events: none;
        `;

        this.effectsRoot?.appendChild(flashOverlay);

        // 执行闪白动画
        this.defer(() => {
            flashOverlay.style.transition = 'opacity 0.5s ease-in-out';
            flashOverlay.style.opacity = '1';

            this.defer(() => {
                flashOverlay.style.opacity = '0';

                this.defer(() => {
                    if (flashOverlay.parentNode) {
                        flashOverlay.parentNode.removeChild(flashOverlay);
                    }
                    // 移除当前滤镜并应用第三阶段效果
                    this.removeDisasterLordFilter();
                    // 应用第三阶段效果（提高亮度）
                    this.defer(() => {
                        this.applyPhase3Effect();
                    }, 100);
                }, 500);
            }, 1000);
        }, 100);
    }

    // 应用第三阶段效果（提高亮度）
    private applyPhase3Effect(): void {
        // 创建第三阶段效果滤镜
        const filterOverlay = document.createElement('div');
        filterOverlay.id = 'disaster-lord-filter';
        filterOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(255, 255, 255, 0.15);
            box-shadow: inset 0 0 100px 30px rgba(255,255,255,0.1);
            pointer-events: none;
            z-index: 9998;
            transition: all 0.5s ease-in-out;
        `;

        this.effectsRoot?.appendChild(filterOverlay);
        console.log('[DEBUG] 应用灾厄之主第三阶段效果');
    }

    // 增加亮度效果（修复缺失的方法）
    private increaseBrightness(): void {
        // 移除可能存在的旧滤镜
        this.removeDisasterLordFilter();

        // 创建新的亮度增加滤镜
        const filterOverlay = document.createElement('div');
        filterOverlay.id = 'disaster-lord-filter-phase3';
        filterOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(255, 255, 255, 0.15);
            box-shadow: inset 0 0 150px 50px rgba(255, 255, 255, 0.3);
            pointer-events: none;
            z-index: 9998;
            transition: all 0.5s ease-in-out;
        `;

        this.effectsRoot?.appendChild(filterOverlay);
        console.log('[DEBUG] 增加灾厄之主第三阶段亮度效果');
    }


    // 获取灾厄之主阶段
    private getDisasterLordPhase(player: Player): 'phase1' | 'phase2' | 'phase3' | null {
        // 检查玩家是否有灾厄之主的各个阶段buff
        if (player.buffs.some(buff => buff.id === 'disaster_lord_phase1')) {
            return 'phase1';
        } else if (player.buffs.some(buff => buff.id === 'disaster_lord_phase2')) {
            return 'phase2';
        } else if (player.buffs.some(buff => buff.id === 'disaster_lord_phase3')) {
            return 'phase3';
        }
        return null;
    }

    // 清除临时防御（普通防御）
    private clearTemporaryDefense(player: Player): void {
        console.log(`[DEBUG] 清除${player.name}的临时防御前:`, player.buffs.find(b => b.id === 'defence'));
        // 查找防御buff
        const defenceBuffIndex = player.buffs.findIndex(buff => buff.id === 'defence');
        if (defenceBuffIndex !== -1) {
            // 移除防御buff
            player.buffs.splice(defenceBuffIndex, 1);
        }
        console.log(`[DEBUG] 清除${player.name}的临时防御后:`, player.buffs.find(b => b.id === 'defence'));

        // 清除本回合的ban效果
        const banBuffIndex = player.buffs.findIndex(buff => buff.id === 'ban');
        if (banBuffIndex !== -1) {
            // 移除ban buff
            player.buffs.splice(banBuffIndex, 1);
            console.log(`[DEBUG] 清除${player.name}的ban效果`);
        }
    }

    private stopped(): boolean {
        if (this.state.gamePhase === 'gameover' || this.haltSequence) {
            this.haltSequence = false;
            return true;
        }
        return false;
    }

    /** 换上下一层敌人。玩家的生命、手牌和牌堆留在场上。 */
    private advanceEndlessLayer(): void {
        const cleared = this.endlessLayer;
        if (cleared >= ENDLESS_ACHIEVEMENT_LAYERS) {
            const fresh = profileStore()?.unlockAchievement('infinite war');
            const def = ACHIEVEMENT_BY_ID.get('infinite war');
            if (fresh && def) toast(lang() === 'zh' ? def.name : def.enName, 'achievement');
        }
        this.endlessLayer += 1;
        const next = endlessFoe(this.endlessLayer);
        const foe = this.state.opponent;
        foe.name = next.name;
        foe.hp = next.hp;
        foe.maxHp = next.maxHp;
        foe.actionPoints = next.actionPoints;
        foe.maxActionPoints = next.actionPoints;
        foe.deck = GameService.createInitialDeck(next.deck, true);
        for (let i = foe.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [foe.deck[i], foe.deck[j]] = [foe.deck[j], foe.deck[i]];
        }
        foe.hand = [];
        foe.discardPile = [];
        foe.buffs = [];
        if (this.config.opponent) {
            this.config.opponent.actionPoints = next.actionPoints;
            this.config.opponent.drawCount = next.drawCount;
            this.config.opponent.hp = next.hp;
            this.config.opponent.maxHp = next.maxHp;
        }
        PlayerService.drawCards(foe, next.initialDrawCount, undefined, false, this.state.usedOnceCards);
        this.opponentCardsThisTurn = 0;
        this.state.currentPlayer = 'player';
        this.state.gamePhase = 'main';
        this.state.playerWon = null;
        this.state.message = tr(`第 ${cleared} 层倒下。第 ${this.endlessLayer} 层出现了。`, `Layer ${cleared} falls. Layer ${this.endlessLayer} steps in.`);
        this.haltSequence = true;
        this.updateUI();
    }

    // 检查游戏是否结束
    private checkGameOver(): void {
        if (this.haltSequence || this.state.gamePhase === 'gameover') return;
        if (this.state.player.hp <= 0) {
            this.state.player.hp = 0;
            this.state.message = '你输了！';
            this.state.playerWon = false;

            // 触发所有符合条件的事件
            const gameData: CardGameEventData = this.getGameData();
            console.log('[CardGame] 玩家失败，检查触发事件，当前游戏数据:', gameData);
            this.triggerEvents('player_lose', gameData);

            this.endGame();
            this.haltSequence = true;
        } else if (this.state.opponent.hp <= 0 && this.gameConfig?.endless) {
            this.state.opponent.hp = 0;
            this.advanceEndlessLayer();
        } else if (this.state.opponent.hp <= 0) {
            this.state.opponent.hp = 0;
            this.state.message = '你赢了！';
            this.state.playerWon = true;

            // 触发所有符合条件的事件
            const gameData: CardGameEventData = this.getGameData();
            console.log('[CardGame] 玩家胜利，检查触发事件，当前游戏数据:', gameData);
            this.triggerEvents('player_win', gameData);

            this.endGame();
            this.haltSequence = true;
        }
    }

    /**
     * 获取当前游戏数据
     */
    private getGameData(): CardGameEventData {
        // 获取玩家本回合出的牌
        const playerCards = this.playedCards.filter(card => card.player === 'player');
        // 获取对手本回合出的牌
        const opponentCards = this.playedCards.filter(card => card.player === 'opponent');

        return {
            player: {
                hp: this.state.player.hp,
                maxHp: this.state.player.maxHp,
                lastPlayedCard: playerCards.length > 0
                    ? playerCards[playerCards.length - 1].card.id
                    : null
            },
            opponent: {
                hp: this.state.opponent.hp,
                maxHp: this.state.opponent.maxHp,
                lastPlayedCard: opponentCards.length > 0
                    ? opponentCards[opponentCards.length - 1].card.id
                    : null
            },
            turn: this.state.turn,
            totalTurns: this.state.turn,
            score: this.calculateScore(),
            ...(this.gameConfig?.endless ? { layersCleared: Math.max(0, this.endlessLayer - 1) } : {}),
        };
    }

    public surrender(): CardGameEventData {
        const result = this.getGameData();
        this.dispose();
        return { ...result, score: -1, player: { ...result.player, hp: 0 } };
    }



    // 结束游戏
    protected endGame(): void {
        if (this.state.gamePhase === 'gameover') return;
        // 移除灾厄之主滤镜
        this.removeDisasterLordFilter();

        this.state.gamePhase = 'gameover';
        this.updateUI();

        if (this.gameOverElement) {
            this.gameOverElement.classList.remove('hidden');
            const finalScoreElement = document.getElementById('final-score');
            if (finalScoreElement) {
                const cleared = Math.max(0, this.endlessLayer - 1);
                finalScoreElement.textContent = this.gameConfig?.endless
                    ? tr(`你倒下了。这一次突破了 ${cleared} 层。`, `You fell. You broke through ${cleared} layers.`)
                    : (this.state.playerWon ? '恭喜你赢了!' : '很遗憾，你输了!');
            }
        }

        // 停止背景音乐
        this.stopBackgroundMusic();

        // 清理特殊对战标志
        resetBattleFlags();

        // 确保游戏循环停止
        this.isRunning = false;

        this.onComplete(this.getGameData());
    }
    /**
     * 计算当前游戏分数
     * 分数基于玩家是否击败对手：击败对手为1分，否则为0分
     */
    private calculateScore(): number {
        // 如果对手生命值小于等于0，玩家获胜，得分为1
        if (this.state.opponent.hp <= 0) {
            return 1;
        }
         // 如果玩家生命值小于等于0，玩家失败，得分为-1
        if (this.state.player.hp <= 0) {
            return -1;
        }
        // 否则得分为0
        return 0;
    }


    protected gameLoop(): void {
        if (this.disposed || this.paused) return;
        console.log('游戏循环执行');
        // 卡牌游戏不需要持续的游戏循环，主要通过事件驱动
        this.update();
        this.draw();

        // 只有在非等待阶段才继续循环，并且确保游戏已经真正开始（选卡界面已隐藏）
        if (this.state.gamePhase !== 'gameover' && this.state.gamePhase !== 'main' &&
            (this.deckSelectionContainer?.style.display === 'none' || !this.deckSelectionContainer)) {
            this.defer(() => this.gameLoop(), 16);
        } else {
            console.log('暂停游戏循环，等待用户输入');
            this.isRunning = false;
        }
    }

    protected update(): void {
        console.log('更新游戏状态，当前阶段:', this.state.gamePhase, '当前玩家:', this.state.currentPlayer);
        // 更新游戏状态，但确保游戏已经真正开始（选卡界面已隐藏）
        if (this.state.gamePhase !== 'gameover' && this.state.gamePhase !== 'main' &&
            (this.deckSelectionContainer?.style.display === 'none' || !this.deckSelectionContainer)) {
            if (this.state.currentPlayer === 'player') {
                this.playerTurn();
            } else {
                this.opponentTurn();
            }
        }
    }

    protected draw(): void {
        console.log('绘制游戏画面');
        // 绘制游戏画面，主要是更新UI
        // 注意：updateUI已经在opponentTurn/playerTurn中调用，避免重复调用
        this.updateScoreDisplay();
    }


    // 为特定角色应用黑幕滤镜（巫婆、梅菲斯特、恶魂、鬼怪）
    private applyCharacterDarkFilter(characterName: string): void {
        // 移除已存在的滤镜
        this.removeCharacterDarkFilter();
        
        // 创建滤镜元素
        const filterOverlay = document.createElement('div');
        filterOverlay.id = 'character-dark-filter';
        filterOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.3);
            pointer-events: none;
            z-index: 9997;
            transition: all 0.5s ease-in-out;
        `;
        
        this.effectsRoot?.appendChild(filterOverlay);
        
        console.log(`[DEBUG] 应用${characterName}黑幕滤镜`);
    }
    
    // 移除角色黑幕滤镜
    private removeCharacterDarkFilter(): void {
        const filterOverlay = document.getElementById('character-dark-filter');
        if (filterOverlay && filterOverlay.parentNode) {
            filterOverlay.parentNode.removeChild(filterOverlay);
            console.log('[DEBUG] 移除角色黑幕滤镜');
        }
    }

    // 检查并应用角色特殊滤镜
    private checkAndApplyCharacterFilter(): void {
        const opponentName = this.state.opponent.name;
        
        // 检查是否是需要应用黑幕滤镜的角色
        const darkFilterCharacters = ['巫婆', '梅菲斯特', '恶魂', '鬼怪'];
        if (darkFilterCharacters.some(character => opponentName.includes(character))) {
            this.applyCharacterDarkFilter(opponentName);
        } else {
            // 如果不是这些角色，确保移除滤镜
            this.removeCharacterDarkFilter();
        }
    }
    
    // 更新UI
    private updateUI(): void {
        if (this.disposed) return;
        this.notifyExperience();
        // 只有在选卡界面隐藏时才更新游戏UI
        if (this.deckSelectionContainer?.style.display === 'none' || !this.deckSelectionContainer) {
            // 检查灾厄之主阶段变化
            this.checkDisasterLordPhaseChange();
            
            // 检查并应用角色特殊滤镜（包括巫婆、梅菲斯特、恶魂、鬼怪的黑幕滤镜）
            this.checkAndApplyCharacterFilter();

            this.updateScoreDisplay();
            UIManager.updatePlayerInfo(this.playerInfoElement, this.state.player, typeof this.config.player!.drawCount === 'function'
                ? this.config.player!.drawCount()!
                : this.config.player!.drawCount!);
            UIManager.updatePlayerInfo(this.opponentInfoElement, this.state.opponent, typeof this.config.opponent!.drawCount === 'function'
                ? this.config.opponent!.drawCount()!
                : this.config.opponent!.drawCount!);
            UIManager.updateHand(
                this.playerHandElement,
                this.state.player.hand,
                this.state.player.id === this.state.currentPlayer,
                this.state.gamePhase,
                this.state.currentPlayer,
                (card) => {
                    if (this.state.currentPlayer === 'player' && this.state.gamePhase === 'main') {
                        this.playCard(this.state.player, card);
                    }
                },
                this.state.player.actionPoints
            );
            UIManager.updateHand(
                this.opponentHandElement,
                this.state.opponent.hand,
                false,
                this.state.gamePhase,
                this.state.currentPlayer,
                () => { } // 对手手牌不需要点击事件
            );
            this.updatePlayedCards(); // 更新已出牌区域

            // 更新buff显示
            UIManager.updatePlayerBuffs(this.playerBuffsElement, this.state.player.buffs);
            UIManager.updateOpponentBuffs(this.opponentBuffsElement, this.state.opponent.buffs);

            // 更新结束回合按钮状态
            if (this.endTurnButton) {
                // 只有在玩家回合且不是抽牌阶段时才启用按钮
                if (this.state.currentPlayer === 'player' && this.state.gamePhase === 'main') {
                    this.endTurnButton.disabled = false;
                    this.endTurnButton.style.opacity = '1';
                } else {
                    this.endTurnButton.disabled = true;
                    this.endTurnButton.style.opacity = '0.5';
                }
            }

            // 更新游戏消息
            if (this.gameMessageElement) {
                this.gameMessageElement.textContent = this.state.message;
            }
        }
    }

    // 检查灾厄之主阶段变化
    private checkDisasterLordPhaseChange(): void {
        // 获取当前灾厄之主阶段
        const currentPhase = this.getDisasterLordPhase(this.state.opponent);

        // 检查是否有灾厄之主buff
        const isDisasterLord = this.state.opponent.buffs.some(buff =>
            buff.id === 'disaster_lord_phase1' ||
            buff.id === 'disaster_lord_phase2' ||
            buff.id === 'disaster_lord_phase3'
        );

        // 如果是灾厄之主且阶段发生变化
        if (isDisasterLord && this.lastDisasterLordPhase !== currentPhase && currentPhase !== null) {
            console.log(`灾厄之主阶段从 ${this.lastDisasterLordPhase} 转换到 ${currentPhase}`);
            this.showDisasterLordPhaseTransition(currentPhase);
            this.updateDisasterLordBgm();
            this.lastDisasterLordPhase = currentPhase;

            // 应用新的滤镜效果
            this.applyDisasterLordFilter();
        }

        // 如果不是灾厄之主，重置记录的阶段并移除滤镜
        if (!isDisasterLord) {
            this.lastDisasterLordPhase = null;
            this.removeDisasterLordFilter();
        }
    }

    // 显示灾厄之主阶段转换动画
    private showDisasterLordPhaseTransition(phase: 'phase1' | 'phase2' | 'phase3'): void {
        // 创建阶段转换文本元素
        const phaseText = document.createElement('div');
        phaseText.className = 'disaster-lord-phase-text';
        phaseText.style.position = 'fixed';
        phaseText.style.top = '50%';
        phaseText.style.left = '50%';
        phaseText.style.transform = 'translate(-50%, -50%)';
        phaseText.style.zIndex = '3000';
        phaseText.style.fontSize = '2em';
        phaseText.style.fontWeight = 'bold';
        phaseText.style.color = '#ff0000';
        phaseText.style.textAlign = 'center';
        phaseText.style.textShadow = '0 0 10px #000';
        phaseText.style.pointerEvents = 'none';

        // 根据阶段设置文本内容
        switch (phase) {
            case 'phase1':
                phaseText.textContent = '灾厄之主·第一阶段';
                break;
            case 'phase2':
                phaseText.textContent = '灾厄之主·第二阶段';
                break;
            case 'phase3':
                phaseText.textContent = '灾厄之主·第三阶段';
                break;
        }

        // 添加到文档中
        this.effectsRoot?.appendChild(phaseText);

        // 3秒后移除元素
        this.defer(() => {
            if (phaseText.parentNode) {
                phaseText.parentNode.removeChild(phaseText);
            }
        }, 3000);
    }

    // 更新已出牌区域卡牌的视觉状态
    private updatePlayedCardsVisualState(): void {
        // 处理统一的已出牌区域
        if (this.playedCardsElement) {
            const cards = this.playedCardsElement.querySelectorAll('.played-card');
            cards.forEach((card, index) => {
                const cardElement = card as HTMLElement;

                // 确保索引在范围内
                if (index < this.playedCards.length) {
                    const playedCard = this.playedCards[index];

                    // 检查是否是当前回合或上一回合出的牌
                    const isCurrentTurnCard = (playedCard.turn === this.state.turn);
                    const isPreviousTurnCard = (playedCard.turn === this.state.turn - 1);

                    // 设置视觉状态
                    if (isCurrentTurnCard) {
                        cardElement.style.opacity = '1';
                        cardElement.style.border = '2px solid #ff6347';
                    } else if (isPreviousTurnCard) {
                        cardElement.style.opacity = '0.7';
                        cardElement.style.border = '2px solid #d4af37';
                    } else {
                        // 更早的牌应该淡出
                        cardElement.style.opacity = '0';
                        cardElement.style.border = '2px solid #888';
                        cardElement.style.transform = 'scale(0.5)';

                        // 在动画结束后移除元素
                        this.defer(() => {
                            if (cardElement.parentNode) {
                                cardElement.parentNode.removeChild(cardElement);
                            }
                        }, 500);
                    }
                }
            });
        }
    }

    public dispose(): void {
        if (this.disposed) return;
        super.dispose();
        this.disposed = true;
        this.listeners.abort();
        for (const timer of this.timers.values()) window.clearTimeout(timer.handle);
        this.timers.clear();
        for (const animation of this.effectsRoot?.getAnimations?.({ subtree: true }) ?? []) animation.cancel();
        this.frozenAnimations = [];
        this.removeDisasterLordFilter();
        this.removeCharacterDarkFilter();
        CardService.onDamage = null;
        cancelAnimationFrame(this.visualizerFrame);
    }

    public restart(): void {
        console.log('[CardGame] 重启游戏');
        if (this.gameConfig?.endless) {
            this.endlessLayer = 1;
            const first = endlessFoe(1);
            if (this.config.opponent) {
                this.config.opponent.actionPoints = first.actionPoints;
                this.config.opponent.drawCount = first.drawCount;
                this.config.opponent.hp = first.hp;
                this.config.opponent.maxHp = first.maxHp;
            }
        }

        // 清理可视化定时器
        if (this.visualizationInterval) {
            clearInterval(this.visualizationInterval);
            this.visualizationInterval = null;
        }
        // 重置游戏状态
        this.state = {
            player: {
                id: 'player',
                name: '玩家',
                hp: typeof this.config.player!.hp === 'function'
                    ? this.config.player!.hp()!
                    : this.config.player!.hp!,
                maxHp: typeof this.config.player!.maxHp === 'function'
                    ? this.config.player!.maxHp()!
                    : this.config.player!.maxHp!,
                actionPoints: typeof this.config.player!.actionPoints === 'function'
                    ? this.config.player!.actionPoints()!
                    : this.config.player!.actionPoints!,
                maxActionPoints: typeof this.config.player!.actionPoints === 'function'
                    ? this.config.player!.actionPoints()!
                    : this.config.player!.actionPoints!,
                deck: GameService.createInitialDeck(
                    typeof this.config.player!.deck === 'function'
                        ? this.config.player!.deck()
                        : this.config.player!.deck,
                    true
                ),
                hand: [],
                discardPile: [],
                buffs: []  // 重置buff列表
            },
            opponent: {
                id: 'opponent',
                name: this.gameConfig?.endless ? endlessFoe(1).name : (this.gameConfig?.opponent?.name || '对手'),
                hp: typeof this.config.opponent!.hp === 'function'
                    ? this.config.opponent!.hp()!
                    : this.config.opponent!.hp!,
                maxHp: typeof this.config.opponent!.maxHp === 'function'
                    ? this.config.opponent!.maxHp()!
                    : this.config.opponent!.maxHp!,
                actionPoints: typeof this.config.opponent!.actionPoints === 'function'
                    ? this.config.opponent!.actionPoints()!
                    : this.config.opponent!.actionPoints!,
                maxActionPoints: typeof this.config.opponent!.actionPoints === 'function'
                    ? this.config.opponent!.actionPoints()!
                    : this.config.opponent!.actionPoints!,
                deck: GameService.createInitialDeck(
                    typeof this.config.opponent!.deck === 'function'
                        ? this.config.opponent!.deck()
                        : this.config.opponent!.deck,
                    true
                ),
                hand: [],
                discardPile: [],
                buffs: []  // 重置buff列表
            },
            currentPlayer: 'player',
            gamePhase: 'draw',
            turn: 1,
            selectedCard: null,
            message: '游戏开始！抽牌阶段。',
            lastPlayedCard: null,
            playerWon: null,
            usedOnceCards: new Set<string>(),
        };

        // 清空已出牌记录
        this.playedCards = [];

        // 隐藏游戏结束界面
        if (this.gameOverElement) {
            this.gameOverElement.classList.add('hidden');
        }

        // 重新开始游戏
        this.startGame();
    }
}

export { CardGame, CardType };
export type { Card, Player };
