/// <reference types="vite/client" />

declare module '*.ink' {
  /** 编译后的 Ink JSON 字符串（见 tools/story/vite-plugin-ink.ts） */
  const json: string;
  export default json;
  /** 场景 knot → 该场景引用的资源（见 tools/story/assets.ts） */
  export const assets: Record<string, { bg: string[]; sprite: string[]; bgm: string[]; sfx: string[]; video: string[]; game: string[] }>;
}

declare const __APP_VERSION__: string;
