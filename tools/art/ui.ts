import { mkdirSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';

const dest = 'public/assets/ui';

/** 줄 사이의 여백이 일정하지 않아 각 줄의 시작점을 원본 픽셀로 둔다. */
async function atlas(sheet: string, columns: number[], rows: number[], names: string[], width: number,
  tune: Record<string, (image: Sharp) => Sharp> = {}) {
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
    const sized = sharp(cropped).resize({ width, withoutEnlargement: true });
    await (tune[name]?.(sized) ?? sized).webp({ quality: 84, alphaQuality: 100 })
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
  ], 640, {
    // 받은 쪽빛 채움은 먹빛 채움과 밝기가 비슷해 내공과 명성 막대가 가려지지 않았다(#303f50과 #322a22).
    // 쪽빛(--accent #2b4c80)에 가깝게 밝기와 채도를 올리고 빛깔을 푸른 쪽으로 돌린다
    'fill-blue': image => image.modulate({ brightness: 1.3, saturation: 2.2, hue: 10 }),
  });
  await atlas('overlays', [0, 748], [0, 410, 816], [
    'settings-frame', 'annals-frame', 'return-scroll', 'notice-scroll', 'note-slip', 'scroll-thumb',
  ], 680);
  // 족자가 길어져도 접힌 테가 본문 한가운데 되풀이되지 않도록 닥섬유만 이어 붙인다.
  const fibers = await sharp('art/prepared/ui/overlays.png')
    .extract({ left: 286, top: 157, width: 160, height: 116 }).png().toBuffer();
  await sharp({ create: { width: 320, height: 232, channels: 3, background: '#f4e7ce' } }).composite([
    { input: fibers, left: 0, top: 0 },
    { input: await sharp(fibers).flop().png().toBuffer(), left: 160, top: 0 },
    { input: await sharp(fibers).flip().png().toBuffer(), left: 0, top: 116 },
    { input: await sharp(fibers).flip().flop().png().toBuffer(), left: 160, top: 116 },
  ]).webp({ quality: 83 }).toFile(dest + '/overlay-paper.webp');
  await atlas('title', [0, 885], [0, 310, 560], ['title-paper', 'title-blue', 'title-pressed', 'title-off'], 810);
  await atlas('title', [0, 1100], [560], ['', 'title-seal'], 220);
  // 한자 양옆의 마른 붓선을 한 쌍으로 만들어 글줄 바깥에만 찍는다.
  const ruleCell = await sharp('art/prepared/ui/title.png')
    .extract({ left: 30, top: 600, width: 1000, height: 180 }).png().toBuffer();
  const rule = await sharp(ruleCell).trim({ background: '#00000000', threshold: 8 })
    .resize({ width: 360 }).png().toBuffer();
  const { height } = await sharp(rule).metadata();
  const top = Math.floor((100 - height) / 2);
  await sharp({ create: { width: 721, height: 100, channels: 4, background: '#00000000' } }).composite([
    { input: rule, left: 0, top },
    { input: await sharp(rule).flop().png().toBuffer(), left: 361, top },
  ]).webp({ quality: 88, alphaQuality: 100 }).toFile(dest + '/title-rules.webp');
}
