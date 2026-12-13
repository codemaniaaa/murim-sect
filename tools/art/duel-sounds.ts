import sharp from 'sharp';

// 설정에서만 쓰는 가로 그림. 칸 경계의 색이 옆 그림으로 번지지 않게 조금씩 덜어 낸다.
const sheet = sharp('art/raw/duel-sounds.png');
const { width, height } = await sheet.metadata();
const w = Math.floor(width / 2);
const h = Math.floor(height / 3);
for (const [i, cue] of ['sword', 'palm', 'qi', 'evade', 'counter', 'finisher'].entries()) {
  const file = `public/assets/duel-sound-${cue}.webp`;
  const { size } = await sheet.clone()
    .extract({ left: i % 2 * w + 6, top: Math.floor(i / 2) * h + 6, width: w - 12, height: h - 12 })
    .resize(360, 240)
    .webp({ quality: 85 })
    .toFile(file);
  console.log(file, size);
}
