import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** 지금 배포 중인 파일은 변환이 모두 끝나고 목록도 쓸 수 있을 때 교체한다. */
export function publishAudio(output: string, manifest: string, build: (directory: string) => object): void {
  mkdirSync(dirname(output), { recursive: true });
  const work = mkdtempSync(output + '.tmp-');
  const next = join(work, 'new');
  const previous = join(work, 'previous');
  const list = join(work, 'manifest.json');
  const lock = output + '.lock';
  try {
    mkdirSync(next);
    const data = build(next);
    if (!readdirSync(next).length && existsSync(output) && readdirSync(output).length) {
      throw new Error('가공한 파일이 없어 기존 소리를 보존했다.');
    }
    writeFileSync(list, JSON.stringify(data, null, 2) + '\n');
    mkdirSync(lock);
    try {
      if (existsSync(output)) renameSync(output, previous);
      try {
        renameSync(next, output);
        try {
          renameSync(list, manifest);
        } catch (error) {
          renameSync(output, next);
          throw error;
        }
      } catch (error) {
        if (existsSync(previous)) renameSync(previous, output);
        throw error;
      }
    } finally {
      rmdirSync(lock);
    }
    rmSync(previous, { recursive: true, force: true });
  } finally {
    // 복원 도중 파일이 잠긴 경우에는 원본이 든 폴더를 남긴다.
    if (!existsSync(previous)) rmSync(work, { recursive: true, force: true });
  }
}
