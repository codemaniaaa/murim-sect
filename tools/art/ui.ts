import { mkdirSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';

const dest = 'public/assets/ui';

/**
 * 종이 그림의 채도. 받은 닥종이는 따뜻한 누런빛이라 선계의 푸른 회색 무대 곁에서 떠 보였다.
 * 사용자가 강호와 선계에서 찍은 시안(1, 0.8, 0.6배)을 보고 0.6배를 골랐다. 화면의 한지색(--paper)도 같은 만큼 낮춘 값이다.
 */
const PAPER_SATURATION = 0.6;
/** 제 빛깔로 뜻을 전하는 그림은 그대로 둔다. 쪽빛·인주·먹의 판과 도장, 채움, 인주 점, 금제의 상태 테다. */
const DYED = /^(indigo|cinnabar|ink|ink-off|stamp-.+|fill-.+|red-dot|seal-done|seal-bound|seal-next|title-blue|title-seal|title-pressed|divider|scroll-thumb)$/;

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
    const toned = tune[name]?.(sized) ?? (DYED.test(name) ? sized : sized.modulate({ saturation: PAPER_SATURATION }));
    await toned.webp({ quality: 84, alphaQuality: 100 }).toFile(dest + '/' + name + '.webp');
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
  // 창과 족자의 속은 그림 대신 한지 결(src/ui/textures/paper.webp)을 깐다. 뒤집어 이은 닥섬유 조각은 같은 얼룩이 되풀이되었다.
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
