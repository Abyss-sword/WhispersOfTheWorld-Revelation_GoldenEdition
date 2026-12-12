import { activeProfileId, profiles, profileStore, restoreProfile, type Profile } from './profiles';
import { fnv1a } from './storage/doc';
import { kv, NS } from './storage/kv';

export interface ProfileBackup {
  format: 'wotw-profile';
  version: 1;
  exportedAt: number;
  name: string;
  documents: Record<string, string>;
}

const allowed = /^(data|route|route-return|experience|saves|save:(?:q|m(?:[1-9]|[12]\d|30)|a(?:[1-9]|10)))$/;

function validateDocument(suffix: string, raw: unknown): raw is string {
  if (!allowed.test(suffix) || typeof raw !== 'string') return false;
  const env = JSON.parse(raw);
  if (!env || env.v !== 1 || !env.data || typeof env.data !== 'object' || Array.isArray(env.data) || env.sum !== fnv1a(JSON.stringify(env.data))) return false;
  if (suffix.startsWith('save:')) return typeof env.data.story === 'string' && !!env.data.visual && !!env.data.beat && Array.isArray(env.data.backlog);
  return true;
}

export function exportProfileBackup(pid: string): ProfileBackup {
  if (activeProfileId.value === pid) profileStore()?.flush();
  const profile = profiles.value.find((p) => p.id === pid);
  if (!profile) throw new Error('missing-profile');
  const prefix = `${NS}p:${pid}:`;
  const documents: Record<string, string> = {};
  for (const key of kv().keys().filter((key) => key.startsWith(prefix))) {
    const suffix = key.slice(prefix.length);
    if (!allowed.test(suffix)) continue;
    const raw = kv().get(key);
    if (!validateDocument(suffix, raw)) throw new Error('corrupt-profile');
    documents[suffix] = raw;
  }
  return { format: 'wotw-profile', version: 1, exportedAt: Date.now(), name: profile.name, documents };
}

export function importProfileBackup(raw: unknown): Profile {
  const b = raw as ProfileBackup;
  if (!b || b.format !== 'wotw-profile' || b.version !== 1 || typeof b.name !== 'string' || !b.documents || typeof b.documents !== 'object' || Array.isArray(b.documents)) throw new Error('invalid-profile-backup');
  const entries = Object.entries(b.documents);
  if (entries.length > 50 || !entries.every(([suffix, value]) => validateDocument(suffix, value))) throw new Error('invalid-profile-backup');
  // The source profile ID is deliberately absent: a backup can never write to another profile.
  return restoreProfile(b.name, Object.fromEntries(entries));
}
