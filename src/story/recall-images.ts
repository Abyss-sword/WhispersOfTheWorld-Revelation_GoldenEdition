import { Story } from 'inkjs';
import { EMPTY_VISUAL, parseTags, reduceVisual, type VisualState } from '../engine/story/tags';

function capture(visual: VisualState, out: Set<string>): void {
  if (visual.bg && visual.bg !== 'none') out.add(`bg:${visual.bg}`);
  for (const file of Object.values(visual.sprites)) {
    if (file && file !== 'none' && file !== 'null') out.add(`sprite:${file}`);
  }
}

function bindQuiet(story: Story, onUnlock: (id: string) => void): void {
  const look = true;
  story.BindExternalFunction('has_card', () => false, look);
  story.BindExternalFunction('card_count', () => 0, look);
  story.BindExternalFunction('has_achievement', () => false, look);
  story.BindExternalFunction('add_card', () => {}, look);
  story.BindExternalFunction('remove_card', () => {}, look);
  story.BindExternalFunction('unlock_achievement', (id: string) => onUnlock(String(id)), look);
}

export interface PlayRecall {
  images: string[];
  tracks: string[];
  achievements: string[];
}

/** 按已经读过的句子重放各章。没读过的句子不改变画面，也不算听过。 */
export function recallForRead(json: string, read: Record<string, readonly string[]>): PlayRecall {
  const story = new Story(json);
  story.onError = () => {};
  const pending: string[] = [];
  bindQuiet(story, (id) => pending.push(id));
  const out = new Set<string>();
  const tracks = new Set<string>();
  const achievements = new Set<string>();
  const takeUnlocks = (keep: boolean) => {
    if (keep) for (const id of pending) achievements.add(id);
    pending.length = 0;
  };
  for (const [scene, ids] of Object.entries(read)) {
    const readIds = new Set(ids);
    const wanted = new Set(ids);
    let armed: boolean;
    let rounds = 6;
    while (wanted.size && rounds--) {
      const before = wanted.size;
      story.ChoosePathString(scene);
      armed = false;
      pending.length = 0;
      let visual: VisualState = { ...EMPTY_VISUAL, sprites: { ...EMPTY_VISUAL.sprites }, sceneId: scene };
      let guard = 2500;
      while (guard-- > 0 && wanted.size) {
        if (story.canContinue) {
          story.Continue();
          const meta = parseTags(story.currentTags ?? []);
          const readLine = !!meta.id && readIds.has(meta.id);
          if (meta.id) armed = readLine;
          takeUnlocks(readLine || (!meta.id && armed));
          if (readLine && meta.id) {
            visual = reduceVisual(visual, meta);
            if (meta.bgm && meta.bgm !== 'none') tracks.add(meta.bgm);
            if (wanted.has(meta.id)) {
              capture(visual, out);
              wanted.delete(meta.id);
            }
          }
          continue;
        }
        const choices = story.currentChoices;
        if (!choices.length) break;
        const saved = story.state.ToJson();
        const vis = visual;
        let pick = -1;
        for (let i = 0; i < choices.length; i++) {
          pending.length = 0;
          story.state.LoadJson(saved);
          story.ChooseChoiceIndex(i);
          if (!story.canContinue) continue;
          story.Continue();
          const meta = parseTags(story.currentTags ?? []);
          pending.length = 0;
          if (meta.id && wanted.has(meta.id)) {
            pick = i;
            break;
          }
        }
        story.state.LoadJson(saved);
        visual = vis;
        pending.length = 0;
        if (pick < 0) break;
        story.ChooseChoiceIndex(pick);
      }
      if (wanted.size === before) break;
    }
  }
  return { images: [...out], tracks: [...tracks], achievements: [...achievements] };
}
