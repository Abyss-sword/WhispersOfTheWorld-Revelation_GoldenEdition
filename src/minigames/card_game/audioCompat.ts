import { audio } from '../../engine/audio';

/**
 * 卡牌游戏沿用旧 AudioManager 的调用方式，这里转接到全局音频引擎。
 * 音量统一由设置决定，旧接口里的音量参数忽略。
 */
const adapter = {
  updateBackgroundMusic(name: string | null): void {
    audio.playBgm(name && name !== 'null' ? name : null);
  },
  stopBackgroundMusic(): void {
    audio.playBgm(null);
  },
  getCurrentBgm(): string {
    return audio.currentBgm.value ?? '';
  },
  playSoundEffect(name: string): void {
    audio.playSfx(name, 'sfx');
  },
  setGameVolume(_v?: number): void {},
  setSoundEffectVolume(_v?: number): void {},
};

export type AudioAdapter = typeof adapter;

export const AudioManager = {
  getInstance: (): AudioAdapter => adapter,
};
