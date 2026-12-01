import { describe, expect, it } from 'vitest';
import { storagePrefix } from './storage-key';

describe('미리보기 저장소', () => {
  it('운영판은 기존 저장 이름을 그대로 읽는다', () => {
    expect(storagePrefix('production', '/murim-sect/')).toBe('murim-sect');
    expect(storagePrefix('production', '/preview/premium-other/')).toBe('murim-sect');
  });
  it('Pages 하위 경로와 다른 곳에 띄운 미리보기 빌드는 같은 전용 저장소를 쓴다', () => {
    const preview = storagePrefix('premium-preview', '/');
    expect(preview).not.toBe('murim-sect');
    expect(storagePrefix('production', '/murim-sect/preview/premium/')).toBe(preview);
  });
});
