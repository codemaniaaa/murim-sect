import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const dest = 'public/assets/ui';

/** 줄 사이의 여백이 일정하지 않아 각 줄의 시작점을 원본 픽셀로 둔다. */
async function atlas(sheet: string, columns: number[], rows: number[], names: string[], width: number) {
  const file = 'art/prepared/ui/' + sheet + '.png';
  const { width: w, height: h } = await sharp(file).metadata();
  for (const [index, name] of names.entries()) {
    const col = index % columns.length;
    const row = Math.floor(index / columns.length);
    const left = columns[col];
    const top = rows[row];
    const cell = await sharp(file).extract({
      left, top, width: (columns[col + 1] ?? w) - left, height: (rows[row + 1] ?? h) - top,
    }).png().toBuffer();
    const cropped = await sharp(cell).trim({ background: '#00000000', threshold: 8 }).png().toBuffer();
    await sharp(cropped).resize({ width, withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 100 })
      .toFile(dest + '/' + name + '.webp');
  }
}

export async function woodblockUI() {
  mkdirSync(dest, { recursive: true });
  await atlas('buttons', [0, 700], [0, 330, 580, 840], [
    'paper', 'paper-hover', 'paper-pressed', 'paper-off', 'indigo', 'cinnabar', 'ink', 'ink-off',
  ], 648);
  await atlas('marks', [0, 450, 890, 1320], [0, 445], [
    'check', 'check-on', 'stamp-ink', 'stamp-indigo', 'check-off', 'check-off-on', 'stamp-red', 'stamp-off',
  ], 144);
}
