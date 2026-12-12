import { describe, expect, it } from 'vitest';
import { Compiler } from 'inkjs/full';
import { recallForRead } from '../../src/story/recall-images';

const SOURCE = `
EXTERNAL unlock_achievement(id)

-> start

=== start
看见了。 #id:seen #bg:a.webp #bgm:bgm2.mp3 #left:guangling/smile.webp
~ unlock_achievement("ending_1")
也看见了。 #id:seen2
没看见。 #id:unseen #bg:b.webp #bgm:bgm9.mp3
~ unlock_achievement("ending_2")
结束。 #id:unseen2
-> END
`;

describe('按读过的句子重算', () => {
  it('没读过的画面、曲目和成就不计入', () => {
    const json = new Compiler(SOURCE).Compile().ToJson() ?? '';
    const found = recallForRead(json, { start: ['seen', 'seen2'] });
    expect(found.images).toContain('bg:a.webp');
    expect(found.images).toContain('sprite:guangling/smile.webp');
    expect(found.images).not.toContain('bg:b.webp');
    expect(found.tracks).toEqual(['bgm2.mp3']);
    expect(found.achievements).toEqual(['ending_1']);
  });
});
