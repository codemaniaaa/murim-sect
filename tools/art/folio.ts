/** 액자 모서리와 책의 제본은 화면 비율이 달라져도 늘어나지 않도록 가장자리 그림으로 쓴다. */
import sharp from 'sharp';

const folder = 'src/ui/textures';
const folio = 'art/raw/folio-sheet.png';
await sharp('art/raw/ink-landscape.png').webp({ quality: 82 }).toFile(`${folder}/ink-landscape.webp`);
await sharp('art/raw/ui-frame.png').extract({ left: 64, top: 76, width: 1126, height: 1102 })
  .resize(580, 580, { fit: 'fill' }).webp({ quality: 94 }).toFile(`${folder}/bronze-frame.webp`);
await sharp(folio).extract({ left: 36, top: 13, width: 837, height: 1164 })
  .resize(510, 710, { fit: 'fill' }).webp({ quality: 89 }).toFile(`${folder}/folio.webp`);
await sharp(folio).extract({ left: 1041, top: 37, width: 164, height: 1117 })
  .resize({ height: 400 }).webp({ quality: 87 }).toFile(`${folder}/silk-tassel.webp`);
await sharp(folio).extract({ left: 122, top: 852, width: 677, height: 224 })
  .resize({ width: 550 }).webp({ quality: 85 }).toFile(`${folder}/folio-hills.webp`);

const emblems = 'art/raw/action-emblems.png';
for (const [name, box] of [
  ['breath-cloud', { left: 38, top: 343, width: 742, height: 365 }],
  ['duel-swords', { left: 870, top: 197, width: 593, height: 632 }],
] as const) {
  await sharp(emblems).extract(box).resize(116, 116, { fit: 'contain', background: '#00000000' })
    .webp({ quality: 92 }).toFile(`${folder}/${name}.webp`);
}
