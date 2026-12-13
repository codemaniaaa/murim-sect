import sharp from 'sharp';

// 먹의 짙기는 투명도에 남긴다. 여백까지 함께 줄여 호의 끝과 튄 방울을 보존한다.
const sheet = sharp('art/raw/duel-brush.png');
const { width, height, hasAlpha } = await sheet.metadata();
if (!hasAlpha || width !== height || width % 2) throw new Error('투명한 정사각형 네 칸이 필요하다.');
const side = width / 2;
for (const [i, mark] of ['sword', 'palm', 'qi', 'burst'].entries()) {
  const file = `public/assets/duel-ink-${mark}.webp`;
  const { size } = await sheet.clone()
    .extract({ left: i % 2 * side, top: Math.floor(i / 2) * side, width: side, height: side })
    .resize(320)
    .webp({ quality: 80, alphaQuality: 100 })
    .toFile(file);
  console.log(file, size);
}

// 먼지는 원화의 옅은 먹과 투명도를 함께 보존한다. 발끝에 맞출 기준선은 높이의 73%다.
const dust = sharp('art/raw/duel-dust.png');
if (!(await dust.metadata()).hasAlpha) throw new Error('투명한 흙먼지 원화가 필요하다.');
const file = 'public/assets/duel-dust.webp';
const { size } = await dust.resize(480, 320).webp({ quality: 86, alphaQuality: 95 }).toFile(file);
console.log(file, size);
