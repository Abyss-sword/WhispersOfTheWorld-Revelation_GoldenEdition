export interface TeamMember {
  id: string;
  handle: string;
  /** 相对 images/about_us/detail/ */
  photo: string;
  role: { zh: string; en: string };
  bio: { zh: string; en: string };
}

export const TEAM: TeamMember[] = [
  {
    id: 'hxt',
    handle: 'hxt',
    photo: 'hanxutong/hxt.png',
    role: { zh: 'CIO、项目总理、视频剪辑、程序员', en: 'CIO, project lead, video editing, programmer' },
    bio: { zh: '负责项目的整体规划和协调工作，确保项目按时完成。', en: 'Planned and coordinated the project and kept it on schedule.' },
  },
  {
    id: 'lly',
    handle: 'lly',
    photo: 'lileyi/icons/icon_7.PNG',
    role: { zh: '技术总监、主程序员', en: 'Technical director, lead programmer' },
    bio: { zh: '专注于核心技术开发和架构设计，确保系统稳定运行。', en: 'Built the core engine and architecture and kept it stable.' },
  },
  {
    id: 'lx',
    handle: 'lx',
    photo: 'luoxi/touxiang.jpg',
    role: { zh: '网站测试、程序员（Minigame 编写）', en: 'QA, programmer (minigames)' },
    bio: { zh: '负责产品质量保证和测试工作，确保产品无缺陷。', en: 'Owned quality assurance and testing.' },
  },
  {
    id: 'srj',
    handle: 'srj',
    photo: 'shiruijie/icon.png',
    role: { zh: 'UI 设计、程序员', en: 'UI design, programmer' },
    bio: { zh: '专注于用户体验和界面设计，让产品更加美观易用。', en: 'Focused on user experience and interface design.' },
  },
  {
    id: 'hwx',
    handle: 'hwx',
    photo: 'huangwenxi/hwx.jpg',
    role: { zh: '美工、UI 设计', en: 'Art, UI design' },
    bio: { zh: '负责视觉设计和美术创作，为项目提供精美的视觉效果。', en: 'Created the visual design and artwork.' },
  },
  {
    id: 'z',
    handle: 'myl',
    photo: 'zhangshurui/icon.jpg',
    role: { zh: '文案剧本、Minigame 设计、网站测试', en: 'Writing, minigame design, QA' },
    bio: { zh: '负责创意内容和游戏设计，为项目提供丰富的故事内容。', en: 'Wrote the story and designed the minigames.' },
  },
];
