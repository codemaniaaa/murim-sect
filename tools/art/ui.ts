import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const dest = 'public/assets/ui';

/** 줄 사이의 여백이 일정하지 않아 각 줄의 시작점을 원본 픽셀로 둔다. */
async function atlas(sheet: string, columns: number[], rows: number[], names: string[], width: number) {
  const file = 'art/prepared/ui/' + sheet + '.png';
  const { width: w, height: h } = await sharp(file).metadata();
  for (const [index, name] of names.entries()) {
    if (!name) continue;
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
  await atlas('frames', [0, 890], [0, 442], ['mount', 'drawer', 'folio', 'cover'], 824);
  const master = 'art/raw/ui/woodblock-kit-master.png';
  await sharp(master).extract({ left: 1545, top: 31, width: 97, height: 58 })
    .webp({ quality: 90 }).toFile(dest + '/spine.webp');
  // 다섯 매듭은 제각각 다른 원본이다. 책이 길어질 때 실의 간격만 벌어진다.
  for (const [index, y] of [110, 204, 293, 382, 469].entries()) {
    await sharp(master).extract({ left: 1545, top: y - 8, width: 36, height: 17 })
      .webp({ quality: 94 }).toFile(dest + '/stitch-' + (index + 1) + '.webp');
  }
  await atlas('tabs', [0, 835], [0, 273, 500, 728], [
    'tab', 'tab-current', 'tab-next', 'tab-sealed', 'header', 'resource', 'red-dot', 'divider',
  ], 620);
  await atlas('meters', [0, 885], [0, 225, 400, 649], [
    'track', 'fill-blue', 'fill-ink', '', 'seal-empty', 'seal-done', 'seal-bound', 'seal-next',
  ], 640);
}
