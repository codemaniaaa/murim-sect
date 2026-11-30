import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from './sfx.json';
import { PATCHES } from './sfx-names';
import { soundsFor } from './sound';

const state = { peak: 10 };
const patches = (e: Parameters<typeof soundsFor>[0]) => soundsFor(e, state).map((s) => s.patch);

describe('사건마다 나는 소리', () => {
  it('큰 징은 환골탈태와 천하제일에만 울린다', () => {
    expect(patches({ type: 'rebirth', gained: 1, bone: 1, count: 1 })).toEqual(['bigGong']);
    expect(patches({ type: 'summit', time: 0 })).toEqual(['bigGong']);
  });

  it('천겁은 벼락이다', () => {
    expect(patches({ type: 'tribulation', gained: 1, sbone: 1, count: 1 })).toEqual(['thunder']);
  });

  it('등선할 때와 선계의 문이 열릴 때는 차오르는 울림이다', () => {
    expect(patches({ type: 'ascend', root: 14 })).toEqual(['ascend']);
    expect(patches({ type: 'trueSummit', time: 0 })).toEqual(['ascend']);
  });

  it('병기, 법보, 호심경을 벼리면 망치 소리가 난다', () => {
    expect(patches({ type: 'forge', weapon: 1 })).toEqual(['forge']);
    expect(patches({ type: 'artifact', artifact: 1 })).toEqual(['forge']);
    expect(patches({ type: 'guard' })).toEqual(['forge']);
  });

  it('얻는 것은 풍경이다', () => {
    expect(patches({ type: 'relic', relic: 1 })).toEqual(['bell']);
  });

  it('징은 올라 본 가장 높은 경지에 닿을 때만 친다', () => {
    expect(soundsFor({ type: 'breakthrough', stage: 10 } as Parameters<typeof soundsFor>[0], state).map((s) => s.patch)).toEqual(['gong']);
    expect(soundsFor({ type: 'breakthrough', stage: 4 } as Parameters<typeof soundsFor>[0], state)).toEqual([]);
  });

  it("큰 일의 소리는 '큰 순간만'에서도 난다", () => {
    for (const e of [
      { type: 'tribulation', gained: 1, sbone: 1, count: 1 },
      { type: 'ascend', root: 1 },
      { type: 'guard' },
    ] as Parameters<typeof soundsFor>[0][]) {
      for (const sound of soundsFor(e, state)) expect(sound.need).toBe(1);
    }
  });
});

describe('효과음 파일', () => {
  it('적어 둔 파일이 모두 있다', () => {
    const files: Record<string, string[] | undefined> = manifest.files;
    for (const patch of PATCHES) for (const file of files[patch] ?? []) expect(existsSync(`public/assets/sfx/${file}`), file).toBe(true);
  });

  it('검이 닿는 소리는 세 벌이다', () => {
    expect(manifest.files.hit).toHaveLength(3);
  });
});
