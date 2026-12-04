/**
 * 줄인 그림을 만든다. 강호 화첩의 칸과 연대기의 그림 띠처럼 작게만 쓰는 자리에 놓는다.
 * 원본은 public/assets에 이미 가공해 둔 그림이다(배경, 초상, 천하오절, 전각, 큰 순간의 그림). 무엇을 얼마로 줄이는지는
 * src/ui/thumbs.ts에 있고 화면이 같은 것을 읽는다. process.ts와 textures.ts가 원본을 낸 뒤에 돌린다(npm run art)
 */
import { readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { thumbHeight, thumbOf } from '../../src/ui/thumbs';

const DIR = 'public/assets';

async function main(): Promise<void> {
  let before = 0;
  let after = 0;
  let count = 0;
  for (const file of readdirSync(DIR).sort()) {
    const height = thumbHeight(file);
    if (height === null) continue;
    const out = `${DIR}/${thumbOf(file)}`;
    // 원본이 줄일 키보다 작으면 키우지 않는다
    await sharp(`${DIR}/${file}`).resize({ height, withoutEnlargement: true, kernel: 'lanczos3' }).webp({ quality: 80, effort: 6 }).toFile(out);
    before += statSync(`${DIR}/${file}`).size;
    after += statSync(out).size;
    count++;
  }
  console.log(`줄인 그림 ${count}장 · 원본 ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB`);
}

await main();
