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
