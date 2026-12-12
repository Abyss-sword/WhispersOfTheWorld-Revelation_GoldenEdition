export interface Track {
  /** 资源文件名（public/assets/bgm 下，统一小写） */
  file: string;
  title: string;
  artist: string;
  kind: 'bgm' | 'battle' | 'se';
  /** 剧情中不会播放的曲目，音乐鉴赏里直接解锁 */
  free?: boolean;
}

const t = (file: string, title: string, artist: string, kind: Track['kind'] = 'bgm', free = false): Track => ({ file, title, artist, kind, ...(free ? { free } : {}) });

export const TRACKS: readonly Track[] = [
  t('bgm_main.mp3', '主界面：殻ノ少女', 'MANYO'),
  t('bgm1.mp3', '旅途-1：夢水の調べ', 'おはる'),
  t('bgm2.mp3', '旅途-2：Hue', 'Daigo Hanada'),
  t('bgm3.mp3', '小憩：Weak Me', 'Daigo Hanada'),
  t('bgm4.mp3', "旅途-3：Paris s'enflamme", 'Joep Beving'),
  t('bgm5.mp3', '旅途-4：Inspiration', 'Frozen Silence'),
  t('bgm6.mp3', '旅途-5：Pfau', 'Daigo Hanada'),
  t('bgm7.mp3', '旅途-6：Doin Nothing', 'Seth Liane'),
  t('bgm8.mp3', '旅途-7：Better Be Silent', 'Seth Liane'),
  t('bgm9.mp3', '旅途-8：不知名の小曲', '未知', 'bgm', true),
  t('bgm10.mp3', '旅途-9：海鸣', '路灰气球'),
  t('bgm11.mp3', '旅途-10：另一个不知名の小曲', '未知', 'bgm', true),
  t('bgm12.mp3', '旅途-11：green to blue', 'Aurenth'),
  t('bgm13.mp3', "旅途-12：don't leave", 'inertia'),
  t('bgm14.mp3', '旅途-13：faraway', 'Aurenth'),
  t('bgm15.mp3', '旅途-14：Homesick', 'Aurenth'),
  t('bgm16.mp3', "旅途-15：i don't feel anything", 'Antent / $werve'),
  t('bgm17.mp3', '旅途-16：coldness', 'Aurenth'),
  t('bgm18.mp3', '旅途-17：frozen in time', 'Aurenth', 'bgm', true),
  t('bgm19.mp3', '旅途-18：rain', 'inertia', 'bgm', true),
  t('bgm20.mp3', '旅途-19：spring world', 'Ødyzon'),
  t('bgm21.mp3', '旅途-20：Van Gogh', 'Virginio Aiello / Vesislava'),
  t('bgm22.mp3', '旅途-21：Passacaille in Barcelona', '坂東祐大'),
  t('bgm23.mp3', '旅途-22：Wild Sea (荒海)', 'Roberto Cacciapaglia / Royal Philharmonic Orchestra'),
  t('bgm24.mp3', '旅途-23：Starry Night', 'Jordan Critz'),
  t('bgm25.mp3', "旅途-24：Valse De L'eau", 'Jordan Critz'),
  t('bgm26.mp3', "旅途-25：Fionnuala's Violin", 'Secret Garden'),
  t('bgm27.mp3', '旅途-26：Passes', 'Helen Jane Long'),
  t('bgm28.mp3', '旅途-27：Forever Alone', 'Jurrivh', 'bgm', true),
  t('bgm29.mp3', '巨石的考验', '—', 'battle'),
  t('bgm30.mp3', '巨石的终极考验', '—', 'battle'),
  t('wupo.mp3', '与巫婆的战斗', '—', 'battle'),
  t('ehun.mp3', '与恶魂的战斗', '—', 'battle'),
  t('guiguai.mp3', '与鬼怪的战斗', '—', 'battle'),
  t('xushu.mp3', '与虚樹的战斗', '—', 'battle'),
  t('guowang.mp3', '与国王的战斗', '—', 'battle'),
  t('sishen.mp3', '与死神（梅菲斯特）的战斗', '—', 'battle'),
  t('zaiezhizhu_phase2.mp3', '与灾厄之主的战斗（阶段1）', '—', 'battle'),
  t('zaiezhizhu.mp3', '与灾厄之主的战斗（阶段2、3）', '—', 'battle'),
  t('zaiezhizhu_phase3.mp3', '与灾厄之主的战斗（未采用版本）', '—', 'battle', true),
  t('caidan.mp3', '无尽的折磨', '—', 'battle'),
  t('card_play.mp3', '卡牌出牌', '—', 'se'),
  t('card_hover.mp3', '卡牌悬停', '—', 'se'),
];
