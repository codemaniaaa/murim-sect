/**
 * 그림 원본(art/raw)을 게임에서 쓰는 크기로 가공해 public/assets에 넣는다.
 * 인물은 투명한 여백을 잘라 내고 줄인다. 배경은 줄이기만 한다.
 * 실행: npm run art
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const RAW = 'art/raw';
const OUT = 'public/assets';
/** 인물 원본을 줄이는 비율. 화면에 그리는 크기의 세 배쯤 되게 남긴다 */
const HERO_SCALE = 0.4;
/** 배경을 줄였을 때의 가로 크기 */
const BG_WIDTH = 1920;
/** 이 값보다 불투명한 점만 인물로 본다 */
const ALPHA_MIN = 8;
/** 아래쪽이 잘린 그림의 끝을 흐리는 높이(원본 픽셀) */
const FADE_ROWS = 40;

interface SpriteInfo {
  file: string;
  /** 가공한 그림의 크기(픽셀) */
  width: number;
  height: number;
  /** 여백을 잘라 낸 원본의 높이(픽셀). 자세끼리 같은 배율로 그리려고 남긴다 */
  sourceHeight: number;
  /** 발이 놓이는 가로 위치. 그림 너비에 대한 비율 */
  anchorX: number;
}

async function figure(name: string, wholeBody: boolean): Promise<SpriteInfo> {
  const input = sharp(`${RAW}/${name}.png`).ensureAlpha();
  const { data, info } = await input.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = (x: number, y: number) => data[(y * width + x) * 4 + 3];

  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha(x, y) <= ALPHA_MIN) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error(`${name}: 그림이 비어 있다`);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;

  // 발의 가로 중심. 선 자세는 아래쪽 12%만 보고, 앉은 자세는 몸 전체를 본다
  const from = wholeBody ? y0 : Math.round(y1 - h * 0.12);
  let sum = 0;
  let weighted = 0;
  for (let y = from; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const a = alpha(x, y);
      sum += a;
      weighted += a * (x - x0);
    }
  }

  // 그림이 아래쪽 가장자리에서 잘려 있으면 잘린 선이 보이지 않게 끝을 흐린다
  const cut = await sharp(`${RAW}/${name}.png`)
    .ensureAlpha()
    .extract({ left: x0, top: y0, width: w, height: h })
    .raw()
    .toBuffer();
  // 눈에 보이지 않을 만큼 옅은 점은 지운다
  for (let i = 3; i < cut.length; i += 4) if (cut[i] <= ALPHA_MIN) cut[i] = 0;
  if (y1 >= height - 2) {
    for (let row = 0; row < FADE_ROWS; row++) {
      const y = h - 1 - row;
      const keep = row / FADE_ROWS;
      for (let x = 0; x < w; x++) cut[(y * w + x) * 4 + 3] = Math.round(cut[(y * w + x) * 4 + 3] * keep);
    }
  }

  const outW = Math.round(w * HERO_SCALE);
  const outH = Math.round(h * HERO_SCALE);
  const file = `${name}.webp`;
  await sharp(cut, { raw: { width: w, height: h, channels: 4 } })
    .resize(outW, outH, { kernel: 'lanczos3' })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(`${OUT}/${file}`);
  return { file, width: outW, height: outH, sourceHeight: h, anchorX: Math.round((weighted / sum / w) * 1000) / 1000 };
}

async function background(name: string): Promise<{ file: string; width: number; height: number }> {
  const file = `${name}.jpg`;
  const info = await sharp(`${RAW}/${name}.png`)
    .resize({ width: BG_WIDTH, kernel: 'lanczos3' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(`${OUT}/${file}`);
  return { file, width: info.width, height: info.height };
}

mkdirSync(OUT, { recursive: true });
const sprites = {
  hero: {
    meditate: await figure('hero-1-meditate', true),
    stance: await figure('hero-1-stance', false),
    attack: await figure('hero-1-attack', false),
    hit: await figure('hero-1-hit', false),
  },
  foe: {
    tough: await figure('foe-tough', false),
    fast: await figure('foe-fast', false),
    heavy: await figure('foe-heavy', false),
  },
  background: await background('bg-1'),
};
writeFileSync('src/stage/sprites.json', `${JSON.stringify(sprites, null, 2)}\n`);
console.log(sprites);
