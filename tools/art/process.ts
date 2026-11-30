/**
 * 그림 원본(art/raw)을 게임에서 쓰는 크기로 가공해 public/assets에 넣는다.
 * 인물은 투명한 여백을 잘라 내고 줄인다. 배경은 줄이기만 한다.
 * 여러 그림을 한 장에 모아 받은 것은 떨어져 있는 덩어리를 찾아 하나씩 잘라 낸다.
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
async function sheet(name: string, names: string[], scale: number, join = SHEET_JOIN, cell = SHEET_CELL): Promise<Record<string, SpriteInfo>> {
  const { data, info } = await sharp(`${RAW}/${name}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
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
    if (row && middle(blob) - middle(row[0]) < gh / 4) row.push(blob);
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
const sprites = {
  // 주인공의 복장. 삼류, 이류와 일류, 절정과 초절정, 화경부터 생사경, 그리고 선계의 세 벌(선의, 쪽빛 겉옷, 진선의 옷)의 차례다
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
    // 선의. 등선한 뒤에 입는다. 연기부터 금단까지다
    await costume('hero-5-sheet', 'hero-5', 0),
    // 선의에 쪽빛 겉옷을 걸쳤다. 원영부터 합체까지다
    await costume('hero-6-sheet', 'hero-6', 0),
    // 금빛 수를 놓은 흰 겉옷과 어깨 깃. 대승부터 진선까지다
    // 앉은 자세의 옷자락과 선 자세의 옷자락 사이가 4픽셀뿐이라 격자를 절반으로 줄여 찾는다
    await costume('hero-7-sheet', 'hero-7', 0, 2),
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
  immortalFoe2: await trio('foes-immortal-2-sheet', 'foe-immortal-2', 0, 2),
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
  disciple: await sheet('disciples-sheet', ['disciple-sit', 'disciple-train'], 0.35),
  // 문파가 자라는 차례대로의 배경. 다섯째는 등선한 뒤의 선계, 여섯째는 대승에 오른 뒤의 천겁이 다가오는 하늘이다
  // 일곱째부터는 선계의 다른 하늘이다. 별밤(금단과 원영), 금빛 서광(화신과 합체), 겁운이 걷힌 하늘(진선). 누각과 바닥은 다섯째와 같은 자리다
  backgrounds: [
    await background('bg-1'),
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
  // 주인공의 상반신 초상. 주인공 책갈피 맨 위의 띠에 얹는다. 복장의 차례(1~7)대로 강호 넷, 선계 셋을 두 장에 나눠 받았다
  // 띠는 배율 1.5의 전체 화면에서도 300픽셀이 안 되지만, 띠보다 크게 얹고 화면이 촘촘해서(배율 125%) 원본의 0.7배로 줄인다
  portraits: [
    ...Object.values(await sheet('portraits-mortal-sheet', ['portrait-1', 'portrait-2', 'portrait-3', 'portrait-4'], 0.7)),
    ...Object.values(await sheet('portraits-immortal-sheet', ['portrait-5', 'portrait-6', 'portrait-7'], 0.7)),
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
};
writeFileSync('src/stage/sprites.json', `${JSON.stringify(sprites, null, 2)}\n`);
console.log(sprites);
