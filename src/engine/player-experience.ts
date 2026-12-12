import { readDoc, writeDoc, type DocSpec } from './storage/doc';

export interface PlayerExperience {
  tutorialComplete: boolean;
  lastDeck: Record<string, number>;
}

export function cardCounts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, n]) => /^[a-z_]+$/.test(id) && Number.isSafeInteger(n) && (n as number) > 0).map(([id, n]) => [id, Math.min(99, n as number)]));
}

const spec = (pid: string): DocSpec<PlayerExperience> => ({
  key: `p:${pid}:experience`, version: 1,
  normalize: (d) => ({ tutorialComplete: d?.tutorialComplete === true, lastDeck: cardCounts(d?.lastDeck) }),
});

export function readExperience(pid: string): PlayerExperience {
  return readDoc(spec(pid)) ?? { tutorialComplete: false, lastDeck: {} };
}

export function updateExperience(pid: string, patch: Partial<PlayerExperience>): void {
  writeDoc(spec(pid), { ...readExperience(pid), ...patch });
}
