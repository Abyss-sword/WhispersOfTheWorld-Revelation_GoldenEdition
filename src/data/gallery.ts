export interface Variant {
  file: string;
  label: string;
}

export interface CastMember {
  id: string;
  name: string;
  variants: Variant[];
}

/** 立绘路径相对于 images/sprite/。同一角色的差分放在一起。 */
export const CAST: readonly CastMember[] = [
  {
    id: 'guangling',
    name: '光泠',
    variants: [
      { file: 'guangling/wubiaoqing.webp', label: '无表情' },
      { file: 'guangling/smile.webp', label: '微笑' },
      { file: 'guangling/smile1.webp', label: '浅笑' },
      { file: 'guangling/tanqi.webp', label: '叹气' },
      { file: 'guangling/jingya.webp', label: '惊讶' },
      { file: 'guangling/down.webp', label: '低头' },
    ],
  },
  {
    id: 'soraki',
    name: '空木錬真',
    variants: [
      { file: 'NPC/shouling.webp', label: '无面具' },
      { file: 'NPC/mianjuman.webp', label: '面具' },
    ],
  },
  { id: 'xushu', name: '虚樹', variants: [{ file: 'NPC/jixieman.webp', label: '虚樹' }] },
  { id: 'mephisto', name: '梅菲斯特', variants: [{ file: 'NPC/zaie.webp', label: '梅菲斯特' }] },
  { id: 'witch', name: '巫婆', variants: [{ file: 'NPC/old_woman.webp', label: '巫婆' }] },
  { id: 'mary', name: '玛丽', variants: [{ file: 'NPC/marry.webp', label: '玛丽' }] },
  { id: 'hermit', name: '隐者', variants: [{ file: 'NPC/yingzhe.webp', label: '隐者' }] },
  { id: 'question', name: '问者', variants: [{ file: 'NPC/questionman.webp', label: '问者' }] },
  { id: 'mysterious', name: '神秘人', variants: [{ file: 'mysterious_man/mysterious_man.webp', label: '神秘人' }] },
  { id: 'slave', name: '奴隶', variants: [{ file: 'NPC/pityman.webp', label: '奴隶' }] },
  { id: 'warden', name: '院长', variants: [{ file: 'NPC/law_man.webp', label: '院长' }] },
  { id: 'medic', name: '医护人员', variants: [{ file: 'NPC/doctor.webp', label: '医护人员' }] },
  { id: 'anji', name: '暗寂', variants: [{ file: 'NPC/anji.webp', label: '暗寂' }] },
  { id: 'dead', name: '死者', variants: [{ file: 'NPC/deadman.webp', label: '死者' }] },
];

export interface CgGroup {
  id: string;
  title: string;
  /** bg 用背景目录，still 用立绘目录里的非人物图 */
  kind: 'bg' | 'still';
  files: string[];
}

export const CG_GROUPS: readonly CgGroup[] = [
  {
    id: 'relic',
    title: '关键之物',
    kind: 'still',
    files: ['NPC/heart.webp', 'NPC/foreverlight.webp', 'NPC/zhongyantear.webp'],
  },
  {
    id: 'battle',
    title: '战斗',
    kind: 'bg',
    files: ['game/chilun.webp', 'game/wupo.webp', 'game/xushu.webp', 'game/meifeisite.webp', 'game/guiguai.webp', 'game/ehun.webp', 'game/zaiezhizhu.webp'],
  },
  { id: 'sc0', title: '序章', kind: 'bg', files: ['sc0.1/0-1-1.webp', 'sc0.1/0-1-2.webp', 'sc0.1/0-1-3.webp', 'sc0.1/caidan.webp'] },
  { id: 'sc1', title: '斑牛镇', kind: 'bg', files: ['sc1.1/1-1-0.webp', 'sc1.1/1-1-1.webp', 'sc1.1/1-1-2.webp', 'sc1.1/1-1-3.webp', 'sc1.1/1-1-4.webp', 'sc1.1/1-1-5.webp', 'sc1.1/1-1-6.webp', 'sc1.1/1-1-7.webp', 'sc1.1/1-1-8.webp', 'sc1.1/1-1-9.webp', 'sc1.1/1-1-10.webp'] },
  { id: 'sc2', title: '村庄', kind: 'bg', files: ['sc1.2/1-2-1.webp', 'sc1.2/1-2-2.webp', 'sc1.2/1-2-3.webp', 'sc1.2/1-2-4.webp', 'sc1.2/1-2-5.webp', 'sc1.2/1-2-6.webp', 'sc1.2/1-2-7.webp', 'sc1.2/1-2-8.webp', 'sc1.2/1-2-9.webp', 'sc1.2/1-2-10.webp', 'sc1.2/1-2-11.webp', 'sc1.2/1-2-12.webp', 'sc1.2/1-2-13.jpg'] },
  { id: 'sc3', title: '齿轮之城', kind: 'bg', files: ['sc2.1/2-1-1.webp', 'sc2.1/2-1-2.webp', 'sc2.1/2-1-3.webp', 'sc2.1/2-1-4.webp', 'sc2.1/2-1-5.webp', 'sc2.1/2-1-6.webp', 'sc2.1/2-1-7.webp', 'sc2.1/2-1-8.webp', 'sc2.1/2-1-9.webp', 'sc2.1/2-1-10.webp', 'sc2.1/2-1-11-png.webp', 'sc2.1/2-1-11-jpg.webp'] },
  { id: 'sc4', title: '山中', kind: 'bg', files: ['sc3.1/3-1-1.webp', 'sc3.1/3-1-2.webp', 'sc3.1/3-1-3.webp', 'sc3.1/3-1-4.webp', 'sc3.1/3-1-5.webp', 'sc3.1/3-1-6.webp', 'sc3.1/3-1-7.webp', 'sc3.1/3-1-8.webp', 'sc3.1/3-1-9.webp', 'sc3.1/3-1-10.webp', 'sc3.1/3-1-11.webp', 'sc3.1/3-1-12.webp', 'sc3.1/3-1-13.webp'] },
  { id: 'sc5', title: '终章', kind: 'bg', files: ['sc4.1/4-1-1.webp', 'sc4.1/4-1-2.webp', 'sc4.1/4-1-3.webp', 'sc4.1/4-1-4.webp', 'sc4.1/4-1-5.webp', 'sc4.1/4-1-6.webp', 'sc4.1/4-1-7.webp', 'sc4.1/4-1-8.webp', 'sc4.1/4-1-9.webp', 'sc4.1/4-1-10.webp', 'sc4.1/4-1-11.webp', 'sc4.1/4-1-12.webp', 'sc4.1/4-1-13.webp', 'sc4.1/4-1-14.webp', 'sc4.1/4-1-15.webp', 'sc4.1/4-1-16.webp', 'sc4.1/4-1-17.webp', 'sc4.1/4-1-18.webp', 'sc4.1/4-1-19.webp', 'sc4.1/4-1-20.webp', 'sc4.1/4-1-21.webp', 'sc4.1/4-1-22.webp', 'sc4.1/4-1-23.webp', 'sc4.1/4-1-24.webp', 'sc4.1/4-1-25.webp', 'sc4.1/4-1-26.webp'] },
];
