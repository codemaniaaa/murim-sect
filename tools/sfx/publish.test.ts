import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { publishAudio } from './publish';

let work: string, out: string, list: string;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'murim-audio-'));
  out = join(work, 'audio');
  list = join(work, 'manifest.json');
  mkdirSync(out);
  writeFileSync(join(out, 'old.mp3'), 'old');
  writeFileSync(list, '{}');
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

it('변환이 중간에 실패해도 이전 목록과 파일을 읽을 수 있다', () => {
  expect(() => publishAudio(out, list, (dir) => {
    writeFileSync(join(dir, 'new.mp3'), 'partial');
    throw Error('변환 실패');
  })).toThrow('변환 실패');
  expect(readFileSync(join(out, 'old.mp3'), 'utf8')).toBe('old');
  expect(readFileSync(list, 'utf8')).toBe('{}');
});

it('완성된 목록을 배치하지 못해도 이전 폴더를 되돌린다', () => {
  expect(() => publishAudio(out, join(work, 'absent', 'list'), (dir) => {
    writeFileSync(join(dir, 'new.mp3'), 'new');
    return {};
  })).toThrow();
  expect(readFileSync(join(out, 'old.mp3'), 'utf8')).toBe('old');
});

it('변환이 끝나면 새 파일과 목록을 함께 쓴다', () => {
  publishAudio(out, list, (dir) => {
    writeFileSync(join(dir, 'new.mp3'), 'new');
    return { file: 'new.mp3' };
  });
  expect(JSON.parse(readFileSync(list, 'utf8')).file).toBe('new.mp3');
  expect(readFileSync(join(out, 'new.mp3'), 'utf8')).toBe('new');
});
