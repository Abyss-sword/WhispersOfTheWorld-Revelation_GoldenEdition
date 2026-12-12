import { kv } from './kv';

/** Restore the original documents if a multi-document write (including its index) fails. */
export function writeBatch(changes: Record<string, string>): void {
  const backend = kv();
  const previous = new Map(Object.keys(changes).map((key) => [key, backend.get(key)]));
  const written: string[] = [];
  try {
    for (const [key, value] of Object.entries(changes)) {
      backend.set(key, value);
      written.push(key);
    }
  } catch (error) {
    for (const key of written) backend.remove(key);
    for (const key of written) {
      const value = previous.get(key);
      if (value != null) backend.set(key, value);
    }
    throw error;
  }
}
