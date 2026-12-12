export type AchievementCategory = 'ending' | 'item' | 'battle' | 'special';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  /** 中文名（剧情语言） */
  name: string;
  /** 英文名 */
  enName: string;
  description: string;
  enDescription: string;
  /** 剧情中尚无获得途径：图鉴中置灰显示，不计入完成度 */
  unavailable?: boolean;
}

const a = (id: string, category: AchievementCategory, name: string, enName: string, description: string, enDescription: string, unavailable = false): AchievementDef => ({
  id, category, name, enName, description, enDescription, ...(unavailable ? { unavailable } : {}),
});

/** id 中的空格是历史遗留（剧本里直接引用），不要改 */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  a('ending_1', 'ending', '永恒世界', 'ETERNUM', '完成结局1', 'Reach Ending 1'),
  a('ending_2', 'ending', '蚀心之刃', 'COR CORRUMPENS', '完成结局2', 'Reach Ending 2'),
  a('ending_3', 'ending', '爱与生的苦恼', 'DIE LIEBE UND DAS LEIDEN DES LEBENS', '完成结局3', 'Reach Ending 3'),
  a('ending_4', 'ending', '永劫无间', 'NARAKA', '完成结局4', 'Reach Ending 4'),
  a('ending_5', 'ending', '美丽新世界', 'BRAVE NEW WORLD', '完成结局5', 'Reach Ending 5'),
  a('ending_6', 'ending', '最终幻想', 'FINAL FANTASY', '完成结局6', 'Reach Ending 6'),
  a('ending_7', 'ending', '最后生还者', 'THE LAST OF US', '完成结局7', 'Reach Ending 7'),
  a('ending_8', 'ending', '消逝的光芒', 'DYING LIGHT', '完成结局8', 'Reach Ending 8'),
  a('item_heart_of_prime', 'item', '始源之心', 'HEART OF THE PRIME', '得到"始源之心"', 'Obtain the Heart of the Prime'),
  a('item_eye_of_eternal_sun', 'item', '永昼之瞳', 'EYE OF THE ETERNAL SUN', '得到"永昼之瞳"', 'Obtain the Eye of the Eternal Sun'),
  a('item_tear_of_terminus', 'item', '终焉之泪', 'TEAR OF TERMINUS', '得到"终焉之泪"', 'Obtain the Tear of Terminus'),
  a('item_key_items_all', 'item', '权力意志', 'DER WILLE ZUR MACHT', '集齐三样"关键之物"', 'Collect all three key items'),
  a('defeat_wraith', 'battle', '鬼泣', 'DEVIL MAY CRY', '击败恶魂（第三章）', 'Defeat the Wraith (Chapter 3)'),
  a('defeat_king', 'battle', '蔑视', 'SCORN', '击败"国王"（第二章）', 'Defeat "the King" (Chapter 2)'),
  a('defeat_disaster', 'battle', '致命一击', 'FATAL FRAME', '击败灾厄之主（终章）', 'Defeat the Lord of Calamity (Finale)'),
  a('escape_3_times', 'special', '逃生', 'OUTLAST', '三次临阵脱逃（拒绝考验、匆匆离开、退缩）', 'Flee three times (refuse, hurry away, back down)'),
  a('enter_village', 'special', '生化危机', 'RESIDENT EVIL VILLAGE', '进入村庄（第一章）', 'Enter the village (Chapter 1)'),
  a('enter_gear', 'special', '化身为人', 'DETROIT: BECOME HUMAN', '进入"齿轮"（第二章）', 'Enter "the Gear" (Chapter 2)'),
  a('enter_cave', 'special', '死或生', 'DEAD OR ALIVE', '进入洞窟（第三章）', 'Enter the cave (Chapter 3)'),
  a('death_ending', 'special', '人类一败涂地', 'HUMAN FALL FLAT', '进入任意死亡结局', 'Reach any death ending'),
  a('amnesia', 'special', '失忆症：黑暗后裔', 'AMNESIA: THE DARK DESCENT', '死亡后失去一切重新开始', 'Lose everything and start over after death'),
  a('complete_stone_trials', 'special', '心魔', 'THE BEAST INSIDE', '通过巨石的所有考验（第一章）', 'Pass every trial of the Monolith (Chapter 1)'),
  a('abandon_human', 'special', '恶灵附身', 'THE EVIL WITHIN', '拒绝救下人类（第二章）', 'Refuse to save the human (Chapter 2)'),
  a('infinite war', 'special', '层层恐惧', 'LAYERS OF FEAR', '在无尽模式的同一次挑战里击败三层敌人', 'Defeat three layers in a single Endless run'),
];

/** 结局 1 到结局 8 里解锁过任意一个，主界面才出现无尽模式。 */
export function hasAnyEnding(got: Readonly<Record<string, number | undefined>>): boolean {
  return ACHIEVEMENTS.some((item) => item.category === 'ending' && got[item.id] != null);
}

export const ACHIEVEMENT_BY_ID: ReadonlyMap<string, AchievementDef> = new Map(ACHIEVEMENTS.map((x) => [x.id, x]));
