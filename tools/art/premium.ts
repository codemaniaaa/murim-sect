/** 열두 그림을 같은 크기의 칸에 놓아 작은 재화와 비급을 한 번에 내려받게 한다. */
import sharp, { type OverlayOptions } from 'sharp';

const source = 'art/raw/premium-ui-sheet.png';
const out = 'src/ui/textures/premium-inventory.webp';
const cell = 112;
const { width, height } = await sharp(source).metadata();
if (!width || !height) throw new Error('재화와 비급 원본의 크기를 읽지 못했다');

// 원본에서 그림 사이의 빈 줄. 둘째 줄 향로의 연기는 나무 꼭대기보다 높이 올라간다.
const rows = [0, 351, 716, height];
const overlays: OverlayOptions[] = [];
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 4; col++) {
    const left = Math.round(width * col / 4);
    const right = Math.round(width * (col + 1) / 4);
    const tile = await sharp(source)
      .extract({ left, top: rows[row], width: right - left, height: rows[row + 1] - rows[row] })
      .png().toBuffer();
    const icon = await sharp(tile).trim({ background: '#00000000', threshold: 8 })
      .resize(cell - 6, cell - 6, { fit: 'contain', background: '#00000000' }).png().toBuffer();
    overlays.push({ input: icon, left: col * cell + 3, top: row * cell + 3 });
  }
}
await sharp({ create: { width: cell * 4, height: cell * 3, channels: 4, background: '#00000000' } })
  .composite(overlays).webp({ quality: 90, alphaQuality: 100 }).toFile(out);

// 네 모서리를 한 장에 모으면 CSS에서 가운데를 비우고 액자 크기에 맞출 수 있다.
const trimSheet = 'art/raw/premium-trim-sheet.png';
const textures = 'src/ui/textures';
const trimPieces = [
  { world: 'mortal', plate: { left: 52, top: 125, width: 674, height: 190 }, corner: { left: 138, top: 447, width: 538, height: 504 } },
  { world: 'immortal', plate: { left: 806, top: 125, width: 677, height: 190 }, corner: { left: 855, top: 448, width: 552, height: 503 } },
];

for (const { world, plate, corner } of trimPieces) {
  await sharp(trimSheet).extract(plate).resize(360, 100, { fit: 'fill' })
    .webp({ quality: 90, alphaQuality: 100 }).toFile(`${textures}/tab-${world}.webp`);

  const size = 96;
  const fit = await sharp(trimSheet).extract(corner).resize(size, size, { fit: 'fill' }).png().toBuffer();
  const corners: OverlayOptions[] = [
    { input: fit, left: 0, top: 0 },
    { input: await sharp(fit).flop().png().toBuffer(), left: 2 * size, top: 0 },
    { input: await sharp(fit).flip().png().toBuffer(), left: 0, top: 2 * size },
    { input: await sharp(fit).rotate(180).png().toBuffer(), left: 2 * size, top: 2 * size },
  ];
  await sharp({ create: { width: size * 3, height: size * 3, channels: 4, background: '#00000000' } })
    .composite(corners).webp({ quality: 90, alphaQuality: 100 }).toFile(`${textures}/corners-${world}.webp`);
}
