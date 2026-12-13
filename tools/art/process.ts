/**
 * 그림 원본(art/raw)을 게임에서 쓰는 크기로 가공해 public/assets에 넣는다.
 * 인물은 투명한 여백을 잘라 내고 줄인다. 배경은 줄이기만 한다.
 * 여러 그림을 한 장에 모아 받은 것은 떨어져 있는 덩어리를 찾아 하나씩 잘라 낸다.
 * 실행: npm run art
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const RAW = 'art/raw';
const OUT = 'public/assets';
const rewardsOnly = process.argv.includes('--rewards-only');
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

/** 덩어리 하나의 테두리 상자와 넓이. 격자 칸의 수로 센다 */
interface Blob {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  area: number;
}

/** 한 장에 모아 받은 그림에서 덩어리를 찾을 때 쓰는 격자 한 칸의 크기(픽셀) */
const SHEET_CELL = 4;
/** 이만큼(격자 칸)까지 떨어진 조각은 같은 덩어리로 본다. 깃발이나 나뭇가지가 떨어져 나가지 않게 한다 */
const SHEET_JOIN = 1;
/** 모아 받은 그림에 깔린 옅은 얼룩을 지우는 기준 */
const SHEET_ALPHA_MIN = 28;

/**
 * 여러 그림을 모아 받은 한 장을 names의 순서대로 잘라 낸다.
 * 순서는 윗줄 왼쪽부터 오른쪽으로, 그다음 아랫줄이다.
 * 그림끼리 몇 픽셀까지 붙어 있으면 격자(cell)를 잘게 줘서 한 덩어리로 묶이지 않게 한다.
 */
async function sheet(name: string, names: string[], scale: number, join = SHEET_JOIN, cell = SHEET_CELL, columns?: number): Promise<Record<string, SpriteInfo>> {
  const { data, info } = await sharp(`${RAW}/${name}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  // 선방 원화 일부는 투명한 자리에도 엷은 안개가 남는다. 인물의 경계는 선형으로 살린다.
  const haze = new Map([['opponent-4', 175], ['opponent-5', 205], ['opponent-6', 102]]).get(name);
  if (haze) {
    for (let i = 3; i < data.length; i += 4) {
      data[i] = Math.max(0, Math.min(255, Math.round((data[i] - haze) * 255 / (244 - haze))));
    }
  }
  const gw = Math.ceil(width / cell);
  const gh = Math.ceil(height / cell);

  // 격자로 줄여서 그림이 있는 칸을 표시하고, 가까운 조각이 이어지게 조금 부풀린다
  const solid = new Uint8Array(gw * gh);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 110) solid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = 1;
    }
  }
  const grown = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (!solid[y * gw + x]) continue;
      for (let dy = -join; dy <= join; dy++) {
        for (let dx = -join; dx <= join; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh) grown[ny * gw + nx] = 1;
        }
      }
    }
  }

  // 이어진 칸끼리 묶는다
  const label = new Int32Array(gw * gh).fill(-1);
  const blobs: Blob[] = [];
  for (let start = 0; start < gw * gh; start++) {
    if (!grown[start] || label[start] >= 0) continue;
    const id = blobs.length;
    const blob: Blob = { x0: gw, y0: gh, x1: -1, y1: -1, area: 0 };
    const queue = [start];
    label[start] = id;
    while (queue.length > 0) {
      const at = queue.pop()!;
      const x = at % gw;
      const y = Math.floor(at / gw);
      blob.area++;
      if (x < blob.x0) blob.x0 = x;
      if (x > blob.x1) blob.x1 = x;
      if (y < blob.y0) blob.y0 = y;
      if (y > blob.y1) blob.y1 = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const next = ny * gw + nx;
        if (grown[next] && label[next] < 0) {
          label[next] = id;
          queue.push(next);
        }
      }
    }
    blobs.push(blob);
  }

  // 큰 덩어리만 남기고, 윗줄 왼쪽부터 차례로 늘어놓는다
  const big = [...blobs].sort((a, b) => b.area - a.area).slice(0, names.length);
  if (big.length < names.length) throw new Error(`${name}: 그림을 ${names.length}개 찾아야 하는데 ${big.length}개뿐이다`);
  const middle = (b: Blob) => (b.y0 + b.y1) / 2;
  big.sort((a, b) => middle(a) - middle(b));
  const rows: Blob[][] = [];
  for (const blob of big) {
    const row = rows[rows.length - 1];
    if (row && (columns ? row.length < columns : middle(blob) - middle(row[0]) < gh / 4)) row.push(blob);
    else rows.push([blob]);
  }
  const ordered = rows.flatMap((row) => row.sort((a, b) => a.x0 - b.x0));

  const result: Record<string, SpriteInfo> = {};
  for (let i = 0; i < names.length; i++) {
    const blob = ordered[i];
    const id = blobs.indexOf(blob);
    const left = Math.max(0, blob.x0 * cell);
    const top = Math.max(0, blob.y0 * cell);
    const w = Math.min(width, (blob.x1 + 1) * cell) - left;
    const h = Math.min(height, (blob.y1 + 1) * cell) - top;

    // 이 덩어리에 속한 점만 옮긴다. 옅은 얼룩은 버린다
    const cut = Buffer.alloc(w * h * 4);
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = left + x;
        const sy = top + y;
        const from = (sy * width + sx) * 4;
        if (label[Math.floor(sy / cell) * gw + Math.floor(sx / cell)] !== id || data[from + 3] <= SHEET_ALPHA_MIN) continue;
        data.copy(cut, (y * w + x) * 4, from, from + 4);
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    const tw = x1 - x0 + 1;
    const th = y1 - y0 + 1;

    // 비고의 작은 아이콘과 같은 위치를 원본 크기로 떼어 내 보상 연출에 쓴다.
    if (/^item-(relic-\d+|artifact-\d+|spring)$/.test(names[i])) {
      await sharp(cut, { raw: { width: w, height: h, channels: 4 } })
        .extract({ left: x0, top: y0, width: tw, height: th })
        .webp({ quality: 92, alphaQuality: 100 })
        .toFile(`${OUT}/reward-${names[i]}.webp`);
    }
    if (rewardsOnly) continue;

    // 바닥에 닿는 자리의 가로 중심
    let sum = 0;
    let weighted = 0;
    for (let y = Math.round(y1 - th * 0.12); y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const a = cut[(y * w + x) * 4 + 3];
        sum += a;
        weighted += a * (x - x0);
      }
    }

    const outW = Math.round(tw * scale);
    const outH = Math.round(th * scale);
    const file = `${names[i]}.webp`;
    await sharp(cut, { raw: { width: w, height: h, channels: 4 } })
      .extract({ left: x0, top: y0, width: tw, height: th })
      .resize(outW, outH, { kernel: 'lanczos3' })
      .webp({ quality: 90, alphaQuality: 100 })
      .toFile(`${OUT}/${file}`);
    result[names[i]] = { file, width: outW, height: outH, sourceHeight: th, anchorX: Math.round((weighted / sum / tw) * 1000) / 1000 };
  }
  return result;
}

async function background(name: string): Promise<{ file: string; width: number; height: number }> {
  const file = `${name}.jpg`;
  const info = await sharp(`${RAW}/${name}.png`)
    .resize({ width: BG_WIDTH, kernel: 'lanczos3' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(`${OUT}/${file}`);
  return { file, width: info.width, height: info.height };
}

/**
 * 복장 한 벌의 네 자세를 한 장에 모아 받은 것을 잘라 낸다. 왼쪽부터 좌선, 준비, 공격, 피격이다.
 * 자세끼리 바싹 붙어 그려진 장은 join을 0으로 줘서 가까운 조각을 잇지 않게 한다. 그래도 붙으면 cell을 줄인다.
 */
async function costume(name: string, prefix: string, join = SHEET_JOIN, cell = SHEET_CELL): Promise<Record<'meditate' | 'stance' | 'attack' | 'hit', SpriteInfo>> {
  const cut = await sheet(name, [`${prefix}-meditate`, `${prefix}-stance`, `${prefix}-attack`, `${prefix}-hit`], 0.85, join, cell);
  return {
    meditate: cut[`${prefix}-meditate`],
    stance: cut[`${prefix}-stance`],
    attack: cut[`${prefix}-attack`],
    hit: cut[`${prefix}-hit`],
  };
}

/** 상대 셋을 한 장에 모아 받은 것을 잘라 낸다. 왼쪽부터 버티는 쪽, 날랜 쪽, 한 방이 무거운 쪽이다 */
async function trio(name: string, prefix: string, join = SHEET_JOIN, cell = SHEET_CELL): Promise<Record<'tough' | 'fast' | 'heavy', SpriteInfo>> {
  const cut = await sheet(name, [`${prefix}-tough`, `${prefix}-fast`, `${prefix}-heavy`], 0.62, join, cell);
  return { tough: cut[`${prefix}-tough`], fast: cut[`${prefix}-fast`], heavy: cut[`${prefix}-heavy`] };
}

/**
 * 묶음으로 받은 셋 가운데 한 사람만 낱장으로 다시 받았을 때 그 자리에 끼운다.
 * 낱장은 묶음보다 훨씬 크게 오므로, 묶음에서 잘랐을 때의 키(sheetHeight)에 맞춰 줄인다. 무대의 배율이 그 키로 정해져 있어서 화면에서의 크기가 그대로다.
 */
async function redrawn(raw: string, name: string, sheetHeight: number, scale: number): Promise<SpriteInfo> {
  const { data, info } = await sharp(`${RAW}/${raw}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4 + 3;
      if (data[at] <= SHEET_ALPHA_MIN) {
        data[at] = 0;
        continue;
      }
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error(`${raw}: 그림이 비어 있다`);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;

  // 바닥에 닿는 자리의 가로 중심
  let sum = 0;
  let weighted = 0;
  for (let y = Math.round(y1 - h * 0.12); y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const a = data[(y * width + x) * 4 + 3];
      sum += a;
      weighted += a * (x - x0);
    }
  }

  const outH = Math.round(sheetHeight * scale);
  const outW = Math.round((w / h) * sheetHeight * scale);
  const file = `${name}.webp`;
  await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: x0, top: y0, width: w, height: h })
    .resize(outW, outH, { kernel: 'lanczos3' })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(`${OUT}/${file}`);
  return { file, width: outW, height: outH, sourceHeight: sheetHeight, anchorX: Math.round((weighted / sum / w) * 1000) / 1000 };
}

/** 경맥 카드의 그림을 줄이는 비율. 액자가 배율 1.5의 전체 화면에서도 300픽셀이 안 된다 */
const MERIDIAN_SCALE = 0.5;
/** 구슬과 옥패를 줄이는 비율 */
const BEAD_SCALE = 0.4;
/**
 * 맥의 길을 칠한 여덟 색의 색상(도) 범위. 받은 그림에서 차례로 대맥, 충맥, 음교맥, 양교맥, 음유맥, 양유맥, 임맥, 독맥이다.
 * 빨강, 주황, 노랑, 초록, 하늘색, 파랑, 보라, 자홍이다
 */
const MERIDIAN_HUES: [number, number][][] = [
  [
    [345, 360],
    [0, 14],
  ],
  [[16, 46]],
  [[47, 75]],
  [[80, 150]],
  [[175, 208]],
  [[209, 255]],
  [[262, 300]],
  [[300, 344]],
];
/**
 * 독맥 가운데 얼굴 옆(귀에서 턱까지)을 지나는 구간. 원본의 세로 픽셀이다.
 * 받은 그림은 얼굴을 빙 두르게 그려서 머리에 테를 두른 것처럼 보였다. 목을 오른 맥이 귀 뒤로 숨었다가
 * 머리 위로 넘어오게 이 사이를 지우고 끝을 흐린다(사용자가 골랐다)
 */
const DOK_TOP_END = 215;
const DOK_TOP_FADE = 30;
const DOK_NECK_START = 345;
const DOK_NECK_FADE = 35;

/** RGBA 원본에서 불투명한 곳의 테두리를 잘라 줄인다 */
async function trimmed(buffer: Buffer, width: number, height: number, scale: number, file: string, modulate?: { hue: number; saturation: number; brightness: number }): Promise<SpriteInfo> {
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (buffer[(y * width + x) * 4 + 3] <= SHEET_ALPHA_MIN) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const outW = Math.round(w * scale);
  const outH = Math.round(h * scale);
  let image = sharp(buffer, { raw: { width, height, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h });
  // modulate는 투명도를 건드리지 않는다. 줄이기 전에 색을 바꿔 둔다
  if (modulate) image = sharp(await image.modulate(modulate).raw().toBuffer(), { raw: { width: w, height: h, channels: 4 } });
  await image.resize(outW, outH, { kernel: 'lanczos3' }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/${file}`);
  return { file, width: outW, height: outH, sourceHeight: h, anchorX: 0.5 };
}

/** 받은 그림의 한 영역만 떼어 낸 RGBA */
function region(data: Buffer, width: number, left: number, top: number, w: number, h: number): Buffer {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) data.copy(out, y * w * 4, ((top + y) * width + left) * 4, ((top + y) * width + left + w) * 4);
  return out;
}

/**
 * 경맥 카드의 그림. 두 장을 받았다.
 * meridian-sheet: 왼쪽은 경락도(쓰지 않는다), 오른쪽 위에서 아래로 돌 구슬, 옥 구슬, 생사현관의 옥패.
 *   옥은 하늘빛으로 나와서 게임의 쪽빛(혈도와 배수의 글자)에 맞게 돌리고 조금 어둡게 한다(사용자가 골랐다).
 * meridian-lines: 경락도 위에 여덟 맥을 색을 달리해 그린 것. 색으로 맥을 하나씩 떼어 내고,
 *   맥을 지운 자리는 둘레의 색으로 메워 바탕으로 쓴다. 바탕과 맥이 같은 그림에서 나와서 어긋나지 않는다
 */
async function meridianArt(): Promise<Record<string, SpriteInfo>> {
  const result: Record<string, SpriteInfo> = {};

  // 구슬 셋. 오른쪽에 세로로 놓였다. 나누는 자리는 구슬 사이의 빈틈(원본의 세로 픽셀)이다
  {
    const { data, info } = await sharp(`${RAW}/meridian-sheet.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const left = Math.round(info.width * 0.62);
    const w = info.width - left;
    const splits = [0, 358, 685, info.height];
    const names = ['bead-stone', 'bead-jade', 'bead-gate'];
    for (let i = 0; i < 3; i++) {
      const h = splits[i + 1] - splits[i];
      const modulate = names[i] === 'bead-jade' ? { hue: 28, saturation: 1.6, brightness: 0.72 } : undefined;
      result[names[i]] = await trimmed(region(data, info.width, left, splits[i], w, h), w, h, BEAD_SCALE, `${names[i]}.webp`, modulate);
    }
  }

  // 맥 여덟과 바탕
  const { data, info } = await sharp(`${RAW}/meridian-lines.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const n = width * height;
  // 맥의 색: 채도가 높고 밝은 점. 살갗과 옷, 머리카락은 채도가 낮다
  const line = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (data[i * 4 + 3] < 77 || max < 0.4 || (max - min) / max <= 0.45) continue;
    const d = max - min;
    const hue = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    const k = MERIDIAN_HUES.findIndex((ranges) => ranges.some(([lo, hi]) => hue >= lo && hue < hi));
    if (k >= 0) line[i] = k;
  }
  const near = (mask: Uint8Array, steps: number): Uint8Array => {
    let cur = mask;
    for (let s = 0; s < steps; s++) {
      const next = new Uint8Array(cur);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (!cur[y * width + x]) continue;
          if (x > 0) next[y * width + x - 1] = 1;
          if (x < width - 1) next[y * width + x + 1] = 1;
          if (y > 0) next[(y - 1) * width + x] = 1;
          if (y < height - 1) next[(y + 1) * width + x] = 1;
        }
      }
      cur = next;
    }
    return cur;
  };

  // 바탕: 색이 있는 점은 티끌까지 지우고 둘레의 색으로 메운다
  const erase = near(Uint8Array.from(line, (k) => (k >= 0 ? 1 : 0)), 3);
  const body = Buffer.from(data);
  const known = Uint8Array.from(erase, (e, i) => (!e && data[i * 4 + 3] > 77 ? 1 : 0));
  for (let pass = 0; pass < 80; pass++) {
    const fills: [number, number, number, number][] = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (known[i] || !erase[i]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const j = i + dy * width + dx;
            if (j === i || !known[j]) continue;
            r += body[j * 4];
            g += body[j * 4 + 1];
            b += body[j * 4 + 2];
            count++;
          }
        }
        if (count > 0) fills.push([i, r / count, g / count, b / count]);
      }
    }
    if (fills.length === 0) break;
    for (const [i, r, g, b] of fills) {
      body[i * 4] = r;
      body[i * 4 + 1] = g;
      body[i * 4 + 2] = b;
      known[i] = 1;
    }
  }
  // 몸은 맥보다 앞에 나서지 않게 빛을 조금 뺀다. 어두운 액자 위에 놓인다
  const bodyRaw = await sharp(body, { raw: { width, height, channels: 4 } }).modulate({ saturation: 0.55 }).raw().toBuffer();
  for (let i = 0; i < n; i++) bodyRaw[i * 4 + 3] = Math.round(bodyRaw[i * 4 + 3] * 0.9);
  const outW = Math.round(width * MERIDIAN_SCALE);
  const outH = Math.round(height * MERIDIAN_SCALE);
  await sharp(bodyRaw, { raw: { width, height, channels: 4 } }).resize(outW, outH, { kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 100 }).toFile(`${OUT}/meridian-body.webp`);
  result['meridian-body'] = { file: 'meridian-body.webp', width: outW, height: outH, sourceHeight: height, anchorX: 0.5 };

  // 맥 하나씩. 흰 바탕에 맥의 자리만 불투명하다. 화면은 이것을 가림판(mask)으로 쓴다
  for (let k = 0; k < MERIDIAN_HUES.length; k++) {
    // 이웃이 적은 점은 티끌이다
    const own = new Uint8Array(n);
    for (let y = 2; y < height - 2; y++) {
      for (let x = 2; x < width - 2; x++) {
        if (line[y * width + x] !== k) continue;
        let count = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (line[(y + dy) * width + x + dx] === k) count++;
        if (count >= 6) own[y * width + x] = 1;
      }
    }
    const grown = near(own, 1);
    const mask = Buffer.alloc(n * 4, 255);
    for (let y = 0; y < height; y++) {
      let keep = 1;
      if (k === 7) keep = Math.max(Math.min(1, Math.max(0, (DOK_TOP_END - y) / DOK_TOP_FADE)), Math.min(1, Math.max(0, (y - DOK_NECK_START) / DOK_NECK_FADE)));
      for (let x = 0; x < width; x++) mask[(y * width + x) * 4 + 3] = grown[y * width + x] ? Math.round(255 * keep) : 0;
    }
    const file = `meridian-${k}.webp`;
    await sharp(mask, { raw: { width, height, channels: 4 } }).blur(0.8).resize(outW, outH, { kernel: 'lanczos3' }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/${file}`);
    result[`meridian-${k}`] = { file, width: outW, height: outH, sourceHeight: height, anchorX: 0.5 };
  }
  return result;
}

const ITEM_NAMES = [
  'item-weapon-0',
  'item-weapon-1',
  'item-weapon-2',
  'item-weapon-3',
  'item-manual',
  'item-relic-0',
  'item-relic-1',
  'item-relic-2',
  'item-relic-3',
  'item-relic-4',
  'item-relic-5',
  'item-relic-6',
  'item-relic-7',
  'item-elixir',
  'item-spring',
];

const ARTIFACT_NAMES = [
  'item-artifact-0',
  'item-artifact-1',
  'item-artifact-2',
  'item-artifact-3',
  'item-artifact-4',
  'item-artifact-5',
  'item-pill',
  'item-furnace',
];

/** 무림대회의 영패, 문파 대전의 전고, 분파의 산문. 한자 도장(會·戰·支)이 있던 칸에 놓는다 */
const SECT_ITEM_NAMES = ['item-token', 'item-drum', 'item-gate'];

mkdirSync(OUT, { recursive: true });
if (rewardsOnly) {
  await sheet('items-sheet', ITEM_NAMES, 1);
  await sheet('artifacts-sheet', ARTIFACT_NAMES, 1);
  process.exit(0);
}
const manifest = 'src/stage/sprites.json';
async function atelierArt() {
  const row = async (source: string, key: string, start = 1) => {
    const files = [0, 1, 2].map(i => `atelier-${key}-${i + start}`);
    const frames = Object.values(await sheet(`atelier-${source}`, files, 0.66, 0, 2));
    if (frames.length !== 3 || frames.some(f => f.width < 160 || f.height < 160 || !Number.isFinite(f.anchorX))) {
      throw Error(`atelier-${source} 그림 사이의 틈 확인 필요`);
    }
    return frames;
  };
  return {
    jewels: [...await row('jewels-1', 'jewel'), ...await row('jewels-2', 'jewel', 4)],
    fires: await row('fires', 'fire'),
    elixirs: await row('elixirs', 'elixir'),
  };
}
if (process.argv.includes('--atelier-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.atelier = await atelierArt();
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}
async function grottoArt() {
  const frames = async (source: string, key: string, count: number, start: number, scale: number) => {
    const files = Array.from({ length: count }, (_, i) => `grotto-${key}-${i + start}`);
    const row = Object.values(await sheet(`grotto-${source}`, files, scale, 0, 2));
    if (row.length !== count || row.some(f => f.height < 80 || f.width < 55 || !Number.isFinite(f.anchorX))) {
      throw Error(`grotto-${source} 그림 사이의 틈 확인 필요`);
    }
    return row;
  };
  return {
    scout: await frames('scout-clear', 'scout', 4, 1, 0.4),
    porter: await frames('porter-sheet', 'porter', 4, 1, 0.38),
    coffer: await frames('coffer-sheet', 'coffer', 3, 1, 0.6),
    treasures: [
      ...await frames('relics-1', 'treasure', 3, 1, 0.6),
      ...await frames('relics-2', 'treasure', 3, 4, 0.6),
      ...await frames('relics-3', 'treasure', 3, 7, 0.6),
    ],
  };
}
if (process.argv.includes('--grotto-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.grotto = await grottoArt();
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}
async function campaignArt() {
  const row = async (source: string, key: string, n: number, start: number, scale: number) => {
    const names = Array.from({ length: n }, (_, i) => `campaign-${key}-${i + start}`);
    const frames = Object.values(await sheet(`campaign-${source}`, names, scale, 0, 2));
    const max = Math.max(...frames.map(f => f.height));
    if (frames.length !== n || frames.some(f => f.height < max * 0.85 || !Number.isFinite(f.anchorX))) {
      throw Error(`campaign-${source} 분리선 확인 필요`);
    }
    return frames;
  };
  const flags = [...await row('colors-1', 'flag', 5, 1, 0.42), ...await row('colors-2', 'flag', 5, 6, 0.42)];
  // 천마교의 금실 술은 깃대와 길이가 같아 아랫변에서 깃대를 따로 짚는다.
  flags[9].anchorX = 0.1;
  return {
    flags,
    leader: await row('leader-sheet', 'leader', 4, 1, 0.48),
    rival: await row('rival-sheet', 'rival', 4, 1, 0.32),
  };
}
if (process.argv.includes('--campaign-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.campaign = await campaignArt();
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}
async function yardArt() {
  const yard: Record<string, SpriteInfo[]> = {};
  for (const key of ['training', 'escort', 'seclusion', 'sweep', 'walk', 'practice', 'read']) {
    const hall = ['training', 'escort', 'seclusion'].includes(key);
    const names = Array.from({ length: hall ? 3 : 4 }, (_, i) => `yard-${key}-${i + 1}`);
    const frames = Object.values(await sheet(`yard-${key}-sheet`, names, hall ? 0.8 : 0.38, 0, 2));
    const max = Math.max(...frames.map(f => f.height));
    if (frames.some(f => !Number.isFinite(f.anchorX) || f.height < max * (hall ? 0.36 : 0.6))) throw Error(`yard-${key} 자세와 분리선 확인 필요`);
    yard[key] = frames;
  }
  return yard;
}
if (process.argv.includes('--yard-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.yard = await yardArt();
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}
async function growthArt() {
  // 일류·생사경·진선. 화첩이 참조하는 일곱 벌 뒤에 같은 번호의 초상과 함께 붙인다.
  const growth = [
    await costume('hero-8-sheet', 'hero-8', 0, 2),
    await costume('hero-9-sheet', 'hero-9', 0, 2),
    await costume('hero-10-sheet', 'hero-10', 0, 2),
  ];
  const faces = Object.values(await sheet('portraits-growth-sheet', ['portrait-8', 'portrait-9', 'portrait-10'], 0.7, 0, 2));
  return { growth, faces };
}
if (process.argv.includes('--growth-only')) {
  const { growth, faces } = await growthArt();
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.heroes.splice(7, growth.length, ...growth);
  data.portraits.splice(7, faces.length, ...faces);
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}

// 세 동작은 별도 목록에 둔다. 수련 중 옷을 갈아입을 때에는 이 그림을 받지 않는다.
async function heroMotions() {
  const robes = [[1, 2, 8], [3, 11, 4], [12, 9], [5, 13, 14], [6, 15, 16], [7, 17, 10]];
  const moves = [];
  for (const [index, row] of robes.entries()) {
    const names = row.flatMap(id => ['strike', 'evade', 'counter'].map(pose => `motion-${id}-${pose}`));
    const frames = Object.values(await sheet(`hero-motion-${index + 1}`, names, 0.88, 0, 2));
    for (const [r, id] of row.entries()) {
      const [strike, evade, counter] = frames.slice(r * 3, r * 3 + 3);
      if ([strike, evade, counter].some(f => f.height < 210 || !Number.isFinite(f.anchorX))) {
        throw Error(`주인공 ${id}번 옷의 분리 결과를 확인한다.`);
      }
      moves[id - 1] = { strike, evade, counter };
    }
  }
  return moves;
}

if (process.argv.includes('--motion-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.heroMotions = await heroMotions();
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}

const actionIds = ['king', 'star', 'emperor', 'lord', 'sage', 'yaksha'];

/** 상대의 옷마다 한 줄이다. 선방의 야차와 결전지의 태고 야차는 대기 그림만 공유한다. */
async function opponentArt() {
  const sheets = [
    ['tough', '2-fast', 'heavy', 'challenger-19'],
    ['2-tough', 'fast', '2-heavy', 'challenger-23'],
    ['3-tough', '3-fast', '3-heavy', 'challenger-26'],
    ['immortal-tough', 'immortal-fast', 'immortal-heavy', 'challenger-27'],
    ['immortal-2-tough', 'immortal-2-fast', 'immortal-2-heavy', 'challenger-31'],
    ['immortal-3-tough', 'immortal-3-fast', 'immortal-3-heavy', 'challenger-34'],
    ['challenger-1', 'challenger-2', 'challenger-3', 'challenger-4'],
    ['challenger-5', 'challenger-6', 'challenger-7', 'challenger-8'],
    ['challenger-9', 'challenger-10', 'challenger-11', 'challenger-12'],
    ['challenger-13', 'challenger-14', 'challenger-15', 'challenger-16'],
    ['challenger-17', 'challenger-18', 'challenger-20', 'challenger-21'],
    ['challenger-22', 'challenger-24', 'challenger-25', 'challenger-28'],
    ['challenger-29', 'challenger-30', 'challenger-32', 'challenger-33'],
  ];
  const opponentActions: Record<string, { attack: SpriteInfo; hit: SpriteInfo; bow: SpriteInfo }> = {};
  for (const [i, row] of sheets.entries()) {
    const names = row.flatMap(id => ['attack', 'hit', 'bow'].map(action => `opponent-${id}-${action}`));
    const images = Object.values(await sheet(`opponent-${i + 1}`, names, 1, 0, 2, 3));
    for (const [j, id] of row.entries()) {
      const [attack, hit, bow] = images.slice(j * 3, j * 3 + 3);
      if ([attack, hit, bow].some(f => f.height < 125 || f.width > 520 || !Number.isFinite(f.anchorX))) {
        throw Error(`상대 원화 ${i + 1}의 ${id} 분리 결과를 확인한다.`);
      }
      opponentActions[`foe-${id}.webp`] = { attack, hit, bow };
    }
  }
  const names = actionIds.map(id => `opponent-${id}-hit`);
  const hits = Object.values(await sheet('opponent-14', names, 0.75, 0, 2, 3));
  const rivalHits = Object.fromEntries(actionIds.map((id, i) => [id, hits[i]]));
  return { opponentActions, rivalHits };
}

if (process.argv.includes('--opponents-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  Object.assign(data, await opponentArt());
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}

const rivalActions: Record<string, { attack: SpriteInfo; bow: SpriteInfo }> = {};
for (const id of actionIds) {
  const prefix = `rival-action-${id}`;
  const [attack, bow] = Object.values(await sheet(prefix, [`${prefix}-attack`, `${prefix}-bow`], 0.62, 0, 2));
  if (attack.width < attack.height * 0.78 || bow.height < attack.height * 0.5) throw Error(prefix);
  rivalActions[id] = { attack, bow };
}
// 같은 옷을 쓰던 일곱 경지. 기존 복장과 초상의 번호는 보존한다.
const robes = [];
for (let n = 11; n <= 17; n++) {
  const frames = await costume(`hero-${n}-sheet`, `hero-${n}`, 0, 2);
  if (Object.values(frames).some(f => f.sourceHeight < frames.stance.sourceHeight * 0.5)) throw Error(`hero-${n}`);
  robes.push(frames);
}
const portraits = [
  ...Object.values(await sheet('portraits-river-sheet', ['portrait-11', 'portrait-12', 'portrait-13', 'portrait-14'], 0.7, 0, 2)),
  ...Object.values(await sheet('portraits-cloud-sheet', ['portrait-15', 'portrait-16', 'portrait-17'], 0.7, 0, 2)),
];
if (process.argv.includes('--realms-only')) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.heroes.splice(10, robes.length, ...robes);
  data.portraits.splice(10, portraits.length, ...portraits);
  data.rivalActions = rivalActions;
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  process.exit(0);
}
const { growth, faces } = await growthArt();
const sprites = {
  heroes: [
    {
      meditate: await figure('hero-1-meditate', true),
      stance: await figure('hero-1-stance', false),
      attack: await figure('hero-1-attack', false),
      hit: await figure('hero-1-hit', false),
    },
    await costume('hero-2-sheet', 'hero-2'),
    await costume('hero-3-sheet', 'hero-3'),
    // 넓은 소매와 긴 검 때문에 자세 사이가 15픽셀까지 좁다. 가까운 조각을 잇지 않는다
    await costume('hero-4-sheet', 'hero-4', 0),
    // 연기
    await costume('hero-5-sheet', 'hero-5', 0),
    // 원영
    await costume('hero-6-sheet', 'hero-6', 0, 2),
    // 대승
    // 앉은 자세의 옷자락과 선 자세의 옷자락 사이가 4픽셀뿐이라 격자를 절반으로 줄여 찾는다
    await costume('hero-7-sheet', 'hero-7', 0, 2),
    ...growth,
    ...robes,
  ],
  foe: {
    tough: await figure('foe-tough', false),
    fast: await figure('foe-fast', false),
    heavy: await figure('foe-heavy', false),
  },
  // 천하오절 다섯 명을 한 장에 모아 받았다. 왼쪽부터 도왕, 창성, 권황, 마존, 검신이고 서열 5위부터 1위의 차례다
  finalFoes: Object.values(
    await sheet('foes-final-sheet', ['foe-final-0', 'foe-final-1', 'foe-final-2', 'foe-final-3', 'foe-final-4'], 0.62),
  ),
  // 선방의 상대 셋을 한 장에 모아 받았다. 왼쪽부터 야차(버티는 쪽), 요호(날랜 쪽), 귀선(한 방이 무거운 쪽)이다
  immortalFoe: await (async () => {
    const cut = await sheet('foes-immortal-sheet', ['foe-immortal-tough', 'foe-immortal-fast', 'foe-immortal-heavy'], 0.62);
    return { tough: cut['foe-immortal-tough'], fast: cut['foe-immortal-fast'], heavy: cut['foe-immortal-heavy'] };
  })(),
  // 강호의 상대를 체형마다 세 단계로 늘렸다. 한 장에 셋씩이고 왼쪽부터 버티는 쪽, 날랜 쪽, 한 방이 무거운 쪽이다
  // 둘째 장은 표사, 낭인, 창수다
  foe2: await trio('foes-2-sheet', 'foe-2'),
  // 셋째 장은 권사, 검객, 협객이다
  foe3: await trio('foes-3-sheet', 'foe-3'),
  // 선방의 상대도 세 단계다. 같은 야차, 요호, 귀선이 더 오래 산 모습이다. 둘째 장은 원영부터 합체까지, 셋째 장은 대승부터다
  // 꼬리와 낫이 옆 그림 가까이까지 뻗어서 가까운 조각을 잇지 않고 격자를 잘게 줘서 찾는다
  // 둘째 장의 야차는 낱장으로 다시 받았다. 같은 그림을 더 촘촘하게 그린 것이라 묶음에서 잘랐을 때의 키(914)에 맞춰 끼운다
  immortalFoe2: {
    ...(await trio('foes-immortal-2-sheet', 'foe-immortal-2', 0, 2)),
    tough: await redrawn('foe-immortal-2-tough.webp', 'foe-immortal-2-tough', 914, 0.62),
  },
  immortalFoe3: await trio('foes-immortal-3-sheet', 'foe-immortal-3', 0, 2),
  // 영수 백호의 두 자세를 한 장에 모아 받았다. 왼쪽이 앉은 자세, 오른쪽이 덮치는 자세다
  beast: await (async () => {
    const cut = await sheet('beast-sheet', ['beast-sit', 'beast-pounce'], 0.4);
    return { sit: cut['beast-sit'], pounce: cut['beast-pounce'] };
  })(),
  // 등선의 문. 구름의 옅은 가장자리를 살려야 해서 덩어리로 자르지 않고 여백만 잘라 낸다
  gate: await figure('gate', true),
  // 선계의 문. 등선의 문과 같은 구도로 받았다. 선방 1위를 꺾은 뒤 같은 자리에 뜬다
  gateTrue: await figure('gate-2', true),
  // 전각 여섯 채를 한 장에 모아 받았다. 윗줄 왼쪽부터 대장간, 약방, 연무장, 아랫줄은 표국, 장경각, 폐관실이다
  // 비고는 한 채를 따로 받았다
  hall: {
    ...(await sheet('halls-sheet', ['hall-forge', 'hall-pharmacy', 'hall-training', 'hall-escort', 'hall-library', 'hall-seclusion'], 0.8)),
    ...(await sheet('hall-vault', ['hall-vault'], 0.26)),
  },
  // 제자 둘. 왼쪽이 좌선, 오른쪽이 수련이다
  // 수련하는 제자의 두 자세는 따로 한 장에 받았다. 치켜든 자세와 내리친 자세를 번갈아 보인다
  disciple: {
    ...(await sheet('disciples-sheet', ['disciple-sit', 'disciple-train'], 0.35)),
    ...(await sheet('disciple-swing-sheet', ['disciple-raise', 'disciple-strike'], 0.35)),
  },
  // 문파가 자라는 차례대로의 배경. 다섯째는 등선한 뒤의 선계, 여섯째는 대승에 오른 뒤의 천겁이 다가오는 하늘이다
  // 일곱째부터는 선계의 다른 하늘이다. 별밤(금단과 원영), 금빛 서광(화신과 합체), 겁운이 걷힌 하늘(진선). 누각과 바닥은 다섯째와 같은 자리다
  backgrounds: [
    await background('bg-1-dawn'),
    await background('bg-2'),
    await background('bg-3'),
    await background('bg-4'),
    await background('bg-5'),
    await background('bg-6'),
    await background('bg-7'),
    await background('bg-8'),
    await background('bg-9'),
  ],
  // 물건 열다섯 개를 한 장에 모아 받았다. 책갈피 안의 항목 앞에 작게 놓인다
  // 윗줄은 병기 넷(목검, 철검, 명검, 신병)과 비급, 가운뎃줄과 아랫줄은 유물 여덟(비동의 층 순서), 영약, 영천수다
  // 법보와 단약, 연단로 여덟 개도 한 장에 모아 받았다. 윗줄은 청홍검, 취령주, 파사인, 혼원번이고 아랫줄은 건곤권, 호심경, 단약, 연단로다
  // 청홍검과 연단로는 무대에도 그린다
  item: {
    ...(await sheet('items-sheet', ITEM_NAMES, 0.4)),
    ...(await sheet('artifacts-sheet', ARTIFACT_NAMES, 0.4)),
    // 다른 물건보다 크게(2,000픽셀 너비에 셋) 받았다. 칸 앞에 2rem도 안 되게 놓이므로 넉넉히 줄인다
    ...(await sheet('sect-items-sheet', SECT_ITEM_NAMES, 0.15)),
  },
  // 주인공의 상반신 초상. 화첩의 일곱 벌 다음에 일류·생사경·진선을 덧붙인다.
  // 띠는 배율 1.5의 전체 화면에서도 300픽셀이 안 되지만, 띠보다 크게 얹고 화면이 촘촘해서(배율 125%) 원본의 0.7배로 줄인다
  portraits: [
    ...Object.values(await sheet('portraits-mortal-sheet', ['portrait-1', 'portrait-2', 'portrait-3', 'portrait-4'], 0.7)),
    ...Object.values(await sheet('portraits-immortal-sheet', ['portrait-5', 'portrait-6', 'portrait-7'], 0.7)),
    ...faces,
    ...portraits,
  ],
  // 제자의 네 계층. 왼쪽부터 삼대 제자, 이대 제자, 일대 제자, 장로를 한 장에 받았다. 문파 책갈피의 제자 칸 왼쪽 액자에 세운다
  // 액자에서는 무릎 위만 보여서 원본의 0.35배로도 넉넉하다
  tiers: Object.values(await sheet('disciple-tiers-sheet', ['tier-1', 'tier-2', 'tier-3', 'tier-4'], 0.35)),
  // 맞수 문파 열 곳의 깃발. 공략하는 차례대로 다섯씩 두 줄로 받았다. 대전 책갈피의 복속한 문파 판에 세운다
  banners: Object.values(await sheet('rival-banners-sheet', Array.from({ length: 10 }, (_, i) => `banner-${i + 1}`), 0.3)),
  // 하계 분파 열 곳의 산문. 지역마다 다르게 세우는 차례대로 다섯씩 두 줄로 받았다. 대전 책갈피의 하계 분파 판에 세운다
  gates: Object.values(await sheet('branch-gates-sheet', Array.from({ length: 10 }, (_, i) => `gate-branch-${i + 1}`), 0.3)),
  // 잠긴 책갈피의 표식. 윗줄의 X자 사슬, 아랫줄의 잠긴 자물쇠와 풀린 사슬에 매달린 열린 자물쇠다
  seal: await sheet('seal-chains-sheet', ['seal-chains', 'seal-lock', 'seal-open'], 0.3),
  // 윗줄은 영근이 자라는 다섯 단계(같은 흙덩이에 같은 비율로 그렸다), 아랫줄은 선골과 금제의 부적이다
  // 단계끼리의 크기 차이를 그대로 쓰므로 모두 같은 배율로 줄인다. 다섯째 나무가 영근 칸의 액자를 넉넉히 채운다
  root: await sheet('spirit-root-sheet', ['root-1', 'root-2', 'root-3', 'root-4', 'root-5', 'item-sbone', 'seal-talisman'], 0.3),
  // 오행 영맥 다섯 줄기(목·화·토·금·수). 한 줄에 다섯 구슬을 나란히 받았다. 주인공 책갈피의 오행 영맥 칸에 놓는다
  veins: Object.values(await sheet('spirit-veins-sheet', ['vein-0', 'vein-1', 'vein-2', 'vein-3', 'vein-4'], 0.65, 1, 2)),
  // 경맥 카드. 맥을 지운 경락도, 맥 여덟의 가림판, 혈도의 구슬 셋이다
  meridian: await meridianArt(),
  // 비무 대결 띠. 윗줄은 체력 막대의 틀, 아랫줄은 초상의 둥근 테, 청동 원판, 이름패다. 틀과 테의 안쪽은 비어 있다
  // 무대에서 작게 쓰이지만 막대의 틀이 길어서, 끝의 구름무늬가 뭉개지지 않게 절반으로만 줄인다
  hud: await sheet('duel-hud-sheet', ['hud-bar', 'hud-ring', 'hud-dial', 'hud-plate'], 0.5),
  // 원영. 주인공의 머리 위에 작게 앉는다. 무대에서 키 30픽셀 남짓이라 많이 줄인다
  nascent: await sheet('nascent', ['nascent'], 0.16),
  rivalActions,
  yard: await yardArt(),
  campaign: await campaignArt(),
  grotto: await grottoArt(),
  atelier: await atelierArt(),
  heroMotions: await heroMotions(),
  ...await opponentArt(),
};
writeFileSync(manifest, `${JSON.stringify(sprites, null, 2)}\n`);
console.log(sprites);
