import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const allowed = new Set(['MIT', 'ISC', 'Apache-2.0']);

describe('direct dependency licenses', () => {
  it('reads MIT, ISC or Apache-2.0 from the installed packages', () => {
    for (const name of ['inkjs', 'preact', '@preact/signals']) {
      const file = path.resolve(import.meta.dirname, '../../node_modules', name, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8')) as { license?: string | { type?: string } };
      const license = typeof pkg.license === 'string' ? pkg.license : pkg.license?.type;
      expect(allowed.has(license ?? ''), `${name} 的许可证是 ${license ?? '空'}`).toBe(true);
    }
  });
});
