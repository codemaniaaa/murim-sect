/**
 * 화면 전체에 깔거나 겹쳐 쓰는 그림을 가공한다. 인물과 배경은 process.ts가 맡는다.
 * - title.png, ending.png, scene-*.png: 타이틀 화면, 끝맺음 장면, 큰 순간에 가득 까는 그림. 줄이지 않고 JPEG로만 바꾼다
 * - paper.png: 한지. 밝기를 고르게 펴고 이어 붙여도 이음매가 보이지 않게 한 뒤, 결만 남긴 투명한 그림으로 만든다
 * - strokes-sheet.png: 붓 자국 여섯 가지. 칸마다 잘라 먹의 짙기를 투명도로 바꾼다. 색은 쓰는 쪽에서 입힌다
 *   굵은 획(stroke-bar)으로는 돌파 줄의 막대에 쓰는 긴 획(stroke-gauge)도 엮는다
 * - book-spine.webp: 무공서의 책등. 흰 바탕에서 띠만 잘라 줄인다. 빛깔은 받은 그대로 쓴다
 * - brand-logo.webp: 붓으로 쓴 제목 '무림 문파'. 글씨만 잘라 먹의 짙기를 투명도로 바꾼다
 * - menu-icons-sheet.webp: 머리 줄 메뉴의 물건 그림 셋. 몸을 한가운데에 두고 잘라 줄이고, 징 옆의 울림 줄은 따로 낸다
 * - paper-fleck.png, book-binding.png, fx-cloud-sheet.png, stroke-rise.png: 흰 바탕의 먹 그림 넷(금박, 제본 실, 구름, 치솟는 획).
 *   먹의 짙기를 투명도로 바꾼다. 금박과 제본 실은 모서리 장식처럼 빛깔을 입혀 스타일의 배경 층으로 내고, 구름과 획은 무대가 물들여 쓴다
 * 실행: npm run art
 */
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const RAW = 'art/raw';
/** 무대(캔버스)와 화면이 주소로 읽는 그림 */
const OUT = 'public/assets';
/** 스타일이 직접 끌어다 쓰는 그림. 빌드할 때 스타일과 함께 묶인다 */
const CSS_OUT = 'src/ui/textures';

// ---------------------------------------------------------------- 가득 까는 그림

/** 큰 순간의 그림. 첫 환골탈태, 천하제일, 등선, 첫 천겁에 한 장씩 가득 깐다 */
const MOMENT_SCENES = ['scene-rebirth', 'scene-summit', 'scene-ascend', 'scene-tribulation'];

async function scene(name: string): Promise<void> {
  const info = await sharp(`${RAW}/${name}.png`).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
  console.log(`${name}.jpg ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
}

// ---------------------------------------------------------------- 한지

/** 이어 붙이는 한 장의 크기(픽셀). 화면에서는 이 절반 크기로 깐다 */
const PAPER_TILE = 512;
/** 밝기를 펼 때 고르게 보는 넓이(픽셀). 이보다 넓은 얼룩은 지워지고 섬유는 남는다 */
const PAPER_FLATTEN = 40;
/** 가장자리에서 이음매를 섞는 너비. 한 장의 크기에 대한 비율 */
const PAPER_BLEND = 0.22;
/** 결의 세기. 밝기가 1% 어긋날 때의 불투명도. 처음에는 0.05였는데 섬유가 눈에 띈다고 해서 낮췄다 */
const PAPER_GAIN = 0.022;
/** 가장 짙은 섬유의 불투명도. 굵은 섬유 몇 가닥만 도드라지지 않게 누른다 */
const PAPER_MAX = 0.1;
/** 이만큼(%)까지의 어긋남은 종이의 고른 바탕으로 보고 지운다. 잔 티끌이 빠지고 섬유만 남아 파일이 작아진다 */
const PAPER_QUIET = 0.45;
/** 결의 빛깔. 어두운 섬유는 먹빛 갈색, 밝은 자리는 흰색이다 */
const PAPER_DARK = [72, 58, 40];
const PAPER_LIGHT = [255, 252, 244];

/** 0에서 1로 부드럽게 오른다 */
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** 한 방향으로 절반을 밀어 겹쳐서 그 방향의 이음매를 없앤다 */
function seamless(src: Float32Array, n: number, vertical: boolean): Float32Array {
  const out = new Float32Array(n * n);
  const band = n * PAPER_BLEND;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const along = vertical ? y : x;
      // 가장자리에 가까울수록 밀어 둔 쪽을 쓴다. 밀어 둔 쪽은 가장자리에서 이어져 있다
      const own = smooth(Math.min(along, n - 1 - along) / band);
      const sx = vertical ? x : (x + n / 2) % n;
      const sy = vertical ? (y + n / 2) % n : y;
      out[y * n + x] = own * src[y * n + x] + (1 - own) * src[sy * n + sx];
    }
  }
  return out;
}

async function paper(): Promise<void> {
  const n = PAPER_TILE;
  const base = sharp(`${RAW}/paper.png`).resize(n, n, { kernel: 'lanczos3' }).greyscale();
  // 아주 조금 흐려서 낱알 같은 티를 누그러뜨린다
  const sharpPixels = await base.clone().blur(0.7).raw().toBuffer();
  const blurPixels = await base.clone().blur(PAPER_FLATTEN).raw().toBuffer();
  // 넓게 흐린 것으로 나눠서 얼룩을 편다. 1이 종이의 바탕이다
  const flat = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) flat[i] = sharpPixels[i] / Math.max(1, blurPixels[i]);
  const detail = seamless(seamless(flat, n, false), n, true);

  const rgba = Buffer.alloc(n * n * 4);
  let covered = 0;
  for (let i = 0; i < n * n; i++) {
    const off = (detail[i] - 1) * 100;
    const color = off < 0 ? PAPER_DARK : PAPER_LIGHT;
    const alpha = Math.min(PAPER_MAX, Math.max(0, Math.abs(off) - PAPER_QUIET) * PAPER_GAIN);
    rgba[i * 4] = color[0];
    rgba[i * 4 + 1] = color[1];
    rgba[i * 4 + 2] = color[2];
    rgba[i * 4 + 3] = Math.round(alpha * 255);
    covered += alpha;
  }
  const info = await sharp(rgba, { raw: { width: n, height: n, channels: 4 } })
    .webp({ quality: 60, alphaQuality: 60, effort: 6 })
    .toFile(`${CSS_OUT}/paper.webp`);
  console.log(`paper.webp ${n}×${n} ${Math.round(info.size / 1024)}KB, 평균 불투명도 ${((covered / (n * n)) * 100).toFixed(1)}%`);
}

// ---------------------------------------------------------------- 붓 자국

/** 이보다 밝으면 바탕으로 본다(0\~255) */
const INK_WHITE = 236;
/** 이보다 어두우면 온전한 먹으로 본다 */
const INK_BLACK = 70;
/** 칸을 나눌 때 먹이 있다고 보는 불투명도 */
const INK_SEEN = 40;
/** 잘라 낸 둘레에 남기는 여백(픽셀) */
const INK_PAD = 6;

/** 윗줄 왼쪽부터의 차례. 가는 가로 획, 굵은 가로 획, 사선 획, 일원상, 먹물 튄 자국 둘 */
const STROKE_NAMES = [
  ['stroke-line', 'stroke-bar', 'stroke-slash'],
  ['stroke-ring', 'splat-burst', 'splat-streak'],
];
/** 스타일에서도 쓰는 것. 제목 밑의 줄과 큰 단추의 몸이다 */
const STROKES_FOR_CSS = ['stroke-line', 'stroke-bar'];

/** 먹이 없는 가장 긴 틈의 한가운데를 찾는다. near 가까이의 틈만 본다 */
function gap(filled: boolean[], near: number, reach: number): number {
  let best = near;
  let bestLength = -1;
  let start = -1;
  for (let i = Math.max(0, near - reach); i <= Math.min(filled.length - 1, near + reach); i++) {
    if (!filled[i]) {
      if (start < 0) start = i;
      const length = i - start + 1;
      if (length > bestLength) {
        bestLength = length;
        best = Math.round((start + i) / 2);
      }
    } else start = -1;
  }
  return best;
}

async function strokes(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/strokes-sheet.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  // 먹의 짙기가 불투명도다
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    alpha[i] = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - data[i]) / (INK_WHITE - INK_BLACK))));
  }
  const rowFilled: boolean[] = [];
  for (let y = 0; y < height; y++) {
    let any = false;
    for (let x = 0; x < width && !any; x++) any = alpha[y * width + x] > INK_SEEN;
    rowFilled.push(any);
  }
  const middle = gap(rowFilled, Math.round(height / 2), Math.round(height / 6));
  const rows = [
    [0, middle],
    [middle, height],
  ];
  for (let r = 0; r < rows.length; r++) {
    const [y0, y1] = rows[r];
    const colFilled: boolean[] = [];
    for (let x = 0; x < width; x++) {
      let any = false;
      for (let y = y0; y < y1 && !any; y++) any = alpha[y * width + x] > INK_SEEN;
      colFilled.push(any);
    }
    const cut1 = gap(colFilled, Math.round(width / 3), Math.round(width / 8));
    const cut2 = gap(colFilled, Math.round((width * 2) / 3), Math.round(width / 8));
    const cols = [
      [0, cut1],
      [cut1, cut2],
      [cut2, width],
    ];
    for (let c = 0; c < cols.length; c++) {
      const [x0, x1] = cols[c];
      // 먹이 있는 자리만 남기고 여백을 잘라 낸다
      let left = x1;
      let right = x0;
      let top = y1;
      let bottom = y0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (alpha[y * width + x] <= INK_SEEN) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
      left = Math.max(x0, left - INK_PAD);
      right = Math.min(x1 - 1, right + INK_PAD);
      top = Math.max(y0, top - INK_PAD);
      bottom = Math.min(y1 - 1, bottom + INK_PAD);
      const w = right - left + 1;
      const h = bottom - top + 1;
      const rgba = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) rgba[(y * w + x) * 4 + 3] = alpha[(top + y) * width + left + x];
      }
      const name = STROKE_NAMES[r][c];
      const image = sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 80, alphaQuality: 88, effort: 6 });
      const out = await image.clone().toFile(`${OUT}/${name}.webp`);
      if (STROKES_FOR_CSS.includes(name)) await image.clone().toFile(`${CSS_OUT}/${name}.webp`);
      console.log(`${name}.webp ${w}×${h} ${Math.round(out.size / 1024)}KB`);
      if (name === 'stroke-bar') {
        // 가장자리에 덧댄 여백 없이 먹만 넘긴다
        const bw = w - INK_PAD * 2;
        const bh = h - INK_PAD * 2;
        const ink = Buffer.alloc(bw * bh);
        for (let y = 0; y < bh; y++) {
          for (let x = 0; x < bw; x++) ink[y * bw + x] = alpha[(top + INK_PAD + y) * width + left + INK_PAD + x];
        }
        await gaugeStroke(ink, bw, bh);
      }
    }
  }
}

// ---------------------------------------------------------------- 막대의 긴 획

/** 긴 획의 크기(픽셀). 화면에서 가장 클 때가 가로 1,500, 세로 18픽셀쯤이다(2560×1440) */
const GAUGE_WIDTH = 2048;
const GAUGE_HEIGHT = 40;
/**
 * 붓끝(닳아 갈라진 오른쪽 끝)의 가로. 긴 획의 16분의 1이다.
 * 화면은 차오르는 자리에 이 붓끝을 따로 얹는다. 스타일의 --tail(6.25%)과 같아야 다 찼을 때 획의 끝과 겹친다
 */
const GAUGE_TAIL = GAUGE_WIDTH / 16;
/** 굵은 획을 머리, 몸통, 붓끝으로 가르는 자리. 획의 가로에 대한 비율이다. 몸통은 위아래가 고른 가운데 토막이다 */
const GAUGE_HEAD_END = 0.23;
const GAUGE_TAIL_START = 0.58;
/**
 * 몸통 토막을 가로로 늘이는 배수. 토막을 뒤집어 가며 이어 붙이는데, 배수를 달리해서 같은 굴곡이 되풀이되어 보이지 않게 한다.
 * 한 가지로 늘이면(다섯 배) 굴곡이 고르게 되풀이됐고, 한 토막을 끝까지 늘이면(열네 배) 자로 그은 줄이 됐다
 */
const GAUGE_BODY_STRETCH = [4.2, 6.1, 3.4, 5.3, 4.7, 6.6, 3.8];
/** 세로를 4분의 1로 줄이면 가는 갈라짐이 옅어진다. 짙기를 이만큼 올려 되살린다 */
const GAUGE_BOOST = 1.6;

/**
 * 돌파 줄의 막대에 쓰는 긴 획(stroke-gauge)과 그 붓끝(stroke-gauge-tip).
 * 받은 굵은 획은 가로가 세로의 세 배인데 막대는 여든 배가 넘는다. 통째로 늘이면 머리와 붓끝이 뭉개진다.
 * 그래서 머리와 붓끝은 모양을 지키고 몸통만 이어 붙여 길게 만든다. 먹의 짙기가 불투명도이고 색은 스타일이 입힌다
 */
async function gaugeStroke(ink: Buffer, width: number, height: number): Promise<void> {
  /** 획의 한 토막을 잘라 정한 크기로 늘인다 */
  const piece = async (x0: number, x1: number, w: number, flip = false): Promise<Buffer> => {
    let image = sharp(ink, { raw: { width, height, channels: 1 } })
      .extract({ left: x0, top: 0, width: x1 - x0, height })
      .resize(w, GAUGE_HEIGHT, { fit: 'fill', kernel: 'lanczos3' });
    if (flip) image = image.flop();
    // 한 채널로 넣어도 색 공간에 따라 세 채널로 나올 수 있다. 첫 채널만 꺼낸다
    return image.extractChannel(0).raw().toBuffer();
  };
  const scale = GAUGE_HEIGHT / height;
  const headEnd = Math.round(width * GAUGE_HEAD_END);
  const tailStart = Math.round(width * GAUGE_TAIL_START);
  const headWidth = Math.round(headEnd * scale);
  const out = new Uint8Array(GAUGE_WIDTH * GAUGE_HEIGHT);
  const put = (src: Buffer, w: number, at: number) => {
    for (let y = 0; y < GAUGE_HEIGHT; y++) {
      for (let x = 0; x < w; x++) {
        const tx = at + x;
        if (tx < 0 || tx >= GAUGE_WIDTH) continue;
        out[y * GAUGE_WIDTH + tx] = Math.min(255, Math.round(src[y * w + x] * GAUGE_BOOST));
      }
    }
  };
  // 몸통은 붓끝과 이어지게 오른쪽에서부터 놓는다. 뒤집은 토막을 번갈아 놓으면 이음매의 높이가 맞는다
  const bodyStart = headWidth;
  let x = GAUGE_WIDTH - GAUGE_TAIL;
  for (let k = 0; x > bodyStart; k++) {
    const w = Math.round((tailStart - headEnd) * scale * GAUGE_BODY_STRETCH[k % GAUGE_BODY_STRETCH.length]);
    x -= w;
    put(await piece(headEnd, tailStart, w, k % 2 === 1), w, x);
  }
  // 머리는 몸통 위에 덮어 놓는다. 몸통의 남는 왼쪽 끝이 가려진다
  put(await piece(0, headEnd, headWidth), headWidth, 0);
  put(await piece(tailStart, width, GAUGE_TAIL), GAUGE_TAIL, GAUGE_WIDTH - GAUGE_TAIL);

  const save = async (name: string, x0: number, w: number) => {
    const rgba = Buffer.alloc(w * GAUGE_HEIGHT * 4);
    for (let y = 0; y < GAUGE_HEIGHT; y++) {
      for (let i = 0; i < w; i++) rgba[(y * w + i) * 4 + 3] = out[y * GAUGE_WIDTH + x0 + i];
    }
    const info = await sharp(rgba, { raw: { width: w, height: GAUGE_HEIGHT, channels: 4 } })
      .webp({ quality: 80, alphaQuality: 90, effort: 6 })
      .toFile(`${CSS_OUT}/${name}.webp`);
    console.log(`${name}.webp ${w}×${GAUGE_HEIGHT} ${(info.size / 1024).toFixed(1)}KB`);
  };
  await save('stroke-gauge', 0, GAUGE_WIDTH);
  // 붓끝은 긴 획의 오른쪽 끝을 그대로 떼어 낸 것이다. 다 찼을 때 획의 끝과 같은 자리에 겹친다
  await save('stroke-gauge-tip', GAUGE_WIDTH - GAUGE_TAIL, GAUGE_TAIL);
}

interface InkBlob {
  id: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  area: number;
}

/**
 * 흰 바탕에 먹으로 그린 시트를 읽어 먹 덩어리를 찾는다. 칸이 고르지 않은 시트에 쓴다.
 * 8픽셀 칸으로 줄여 먹이 있는 칸을 찾고, 둘레 셋 칸까지 이어 본다. 먹의 짙기가 불투명도다
 */
async function inkBlobs(file: string): Promise<{ alpha: Uint8Array; width: number; height: number; label: Int32Array; gw: number; blobs: InkBlob[] }> {
  const { data, info } = await sharp(`${RAW}/${file}`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    alpha[i] = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - data[i]) / (INK_WHITE - INK_BLACK))));
  }
  const gw = Math.ceil(width / BLOB_CELL);
  const gh = Math.ceil(height / BLOB_CELL);
  const solid = new Uint8Array(gw * gh);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (alpha[y * width + x] > INK_SEEN) solid[Math.floor(y / BLOB_CELL) * gw + Math.floor(x / BLOB_CELL)] = 1;
  const label = new Int32Array(gw * gh).fill(-1);
  const blobs: InkBlob[] = [];
  for (let start = 0; start < gw * gh; start++) {
    if (!solid[start] || label[start] >= 0) continue;
    const id = blobs.length;
    const box: InkBlob = { id, x0: gw, y0: gh, x1: -1, y1: -1, area: 0 };
    const queue = [start];
    label[start] = id;
    while (queue.length > 0) {
      const at = queue.pop()!;
      const cx = at % gw;
      const cy = Math.floor(at / gw);
      box.area++;
      box.x0 = Math.min(box.x0, cx);
      box.y0 = Math.min(box.y0, cy);
      box.x1 = Math.max(box.x1, cx);
      box.y1 = Math.max(box.y1, cy);
      for (let dy = -BLOB_JOIN; dy <= BLOB_JOIN; dy++) {
        for (let dx = -BLOB_JOIN; dx <= BLOB_JOIN; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const next = ny * gw + nx;
          if (solid[next] && label[next] < 0) {
            label[next] = id;
            queue.push(next);
          }
        }
      }
    }
    blobs.push(box);
  }
  return { alpha, width, height, label, gw, blobs };
}

/**
 * 작은 덩어리(획 끝에 튄 먹 방울)를 가장 가까운 큰 덩어리에 붙인다. 칸의 이름표를 큰 덩어리의 것으로 바꾸고 상자를 넓힌다
 */
function absorbSpecks(label: Int32Array, blobs: InkBlob[], keep: InkBlob[]): void {
  for (const speck of blobs) {
    if (keep.includes(speck)) continue;
    const mx = (speck.x0 + speck.x1) / 2;
    const my = (speck.y0 + speck.y1) / 2;
    const near = (b: InkBlob) => Math.hypot(Math.max(b.x0 - mx, 0, mx - b.x1), Math.max(b.y0 - my, 0, my - b.y1));
    const host = keep.reduce((a, b) => (near(b) < near(a) ? b : a));
    for (let i = 0; i < label.length; i++) if (label[i] === speck.id) label[i] = host.id;
    host.x0 = Math.min(host.x0, speck.x0);
    host.y0 = Math.min(host.y0, speck.y0);
    host.x1 = Math.max(host.x1, speck.x1);
    host.y1 = Math.max(host.y1, speck.y1);
  }
}

/** 덩어리 하나를 잘라 먹의 짙기를 불투명도로 한 그림으로 쓴다. 옆 덩어리가 상자 안으로 들어와도 묻어나지 않는다 */
async function writeBlob(name: string, sheet: Awaited<ReturnType<typeof inkBlobs>>, box: InkBlob): Promise<void> {
  const { alpha, width, height, label, gw } = sheet;
  const left = Math.max(0, box.x0 * BLOB_CELL - INK_PAD);
  const top = Math.max(0, box.y0 * BLOB_CELL - INK_PAD);
  const right = Math.min(width - 1, (box.x1 + 1) * BLOB_CELL + INK_PAD);
  const bottom = Math.min(height - 1, (box.y1 + 1) * BLOB_CELL + INK_PAD);
  const w = right - left + 1;
  const h = bottom - top + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = left + x;
      const sy = top + y;
      if (label[Math.floor(sy / BLOB_CELL) * gw + Math.floor(sx / BLOB_CELL)] !== box.id) continue;
      rgba[(y * w + x) * 4 + 3] = alpha[sy * width + sx];
    }
  }
  const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 80, alphaQuality: 88, effort: 6 }).toFile(`${OUT}/${name}.webp`);
  console.log(`${name}.webp ${w}×${h} ${Math.round(out.size / 1024)}KB`);
}

/** 덩어리를 찾을 때의 칸 크기와 이어 보는 칸 수 */
const BLOB_CELL = 8;
const BLOB_JOIN = 3;

/**
 * 먹의 연출(ink-fx-sheet.png). 절초의 획 하나, 번개 둘, 기운 방울 셋이다.
 * 가장 넓은 것이 절초의 획, 키가 큰 둘이 번개(왼쪽부터), 남은 작은 셋이 기운 방울(왼쪽부터)이다
 */
async function inkFx(): Promise<void> {
  const sheet = await inkBlobs('ink-fx-sheet.png');
  const pieces = sheet.blobs.filter((b) => b.area >= 4);
  if (pieces.length !== 6) throw new Error(`ink-fx-sheet: 먹 덩어리가 ${pieces.length}개다. 여섯이어야 한다`);
  const byWidth = [...pieces].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0));
  const slash = byWidth[0];
  const rest = pieces.filter((p) => p !== slash).sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0));
  const bolts = rest.slice(0, 2).sort((a, b) => a.x0 - b.x0);
  const motes = rest.slice(2).sort((a, b) => a.x0 - b.x0);
  const named: [string, InkBlob][] = [
    ['fx-ult', slash],
    ['fx-bolt-0', bolts[0]],
    ['fx-bolt-1', bolts[1]],
    ['fx-mote-0', motes[0]],
    ['fx-mote-1', motes[1]],
    ['fx-mote-2', motes[2]],
  ];
  for (const [name, box] of named) await writeBlob(name, sheet, box);
}

/**
 * 검기의 호(slash-arc-sheet.png). 왼쪽이 내려베는 호, 오른쪽이 올려베는 호다.
 * 가장 큰 덩어리 둘을 호로 보고, 획 끝에 튄 방울은 가까운 호에 붙인다
 */
async function slashArcs(): Promise<void> {
  const sheet = await inkBlobs('slash-arc-sheet.png');
  const arcs = [...sheet.blobs].sort((a, b) => b.area - a.area).slice(0, 2);
  if (arcs.length !== 2 || arcs[1].area < 200) throw new Error('slash-arc-sheet: 호 둘을 찾지 못했다');
  absorbSpecks(sheet.label, sheet.blobs, arcs);
  arcs.sort((a, b) => a.x0 - b.x0);
  await writeBlob('slash-arc-0', sheet, arcs[0]);
  await writeBlob('slash-arc-1', sheet, arcs[1]);
}

/** 기운 소용돌이의 크기. 무대에서 지름 300픽셀 안팎으로 그려져 이만하면 넉넉하다 */
const AURA_SIZE = 512;

/**
 * 기운의 소용돌이(aura-swirl.png). 먹의 농담을 그대로 불투명도로 쓴다.
 * 무대가 그림의 한가운데를 축으로 돌리므로, 가장 짙은 먹(소용돌이의 눈)을 가운데에 두고
 * 가장 멀리 번진 먹까지 들어가는 정사각형으로 자른다
 */
async function auraSwirl(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/aura-swirl.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] < 40) {
        sx += x;
        sy += y;
        n++;
      }
    }
  }
  if (n === 0) throw new Error('aura-swirl: 짙은 먹이 없다');
  const cx = Math.round(sx / n);
  const cy = Math.round(sy / n);
  let reach = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] < INK_WHITE - 6) reach = Math.max(reach, Math.hypot(x - cx, y - cy));
    }
  }
  const half = Math.ceil(reach) + 4;
  const side = half * 2;
  const rgba = Buffer.alloc(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const px = cx - half + x;
      const py = cy - half + y;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      rgba[(y * side + x) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - data[py * width + px]) / (INK_WHITE - INK_BLACK))));
    }
  }
  const out = await sharp(rgba, { raw: { width: side, height: side, channels: 4 } })
    .resize(AURA_SIZE, AURA_SIZE)
    .webp({ quality: 80, alphaQuality: 88, effort: 6 })
    .toFile(`${OUT}/aura-swirl.webp`);
  console.log(`aura-swirl.webp ${AURA_SIZE}×${AURA_SIZE} (눈 ${cx},${cy}, 반지름 ${half}) ${Math.round(out.size / 1024)}KB`);
}

/** 경지 낙관의 바탕 크기. 화면에서 한 변이 80픽셀 안팎이라 배율 2.5까지 넉넉하다 */
const SEAL_SIZE = 256;

/**
 * 경지 낙관의 바탕(seal-base.png). 글자 없는 빈 인장이다. 먹의 짙기를 불투명도로 바꿔 화면이 가림판(mask)으로 쓰고 인주색을 칠한다.
 * 먹이 찍힌 테두리까지 잘라 정사각으로 줄인다. 화면은 이것을 낙관의 크기대로 늘여 쓴다
 */
async function sealBase(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/seal-base.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] >= INK_WHITE - 6) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) throw new Error('seal-base: 먹이 없다');
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ink = data[(y0 + y) * width + x0 + x];
      rgba[(y * w + x) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - ink) / (INK_WHITE - INK_BLACK))));
    }
  }
  const image = sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .resize(SEAL_SIZE, SEAL_SIZE, { fit: 'fill' })
    .webp({ quality: 85, alphaQuality: 90, effort: 6 });
  const out = await image.clone().toFile(`${OUT}/seal-base.webp`);
  // 위쪽 띠의 제목 곁에 찍는 인장도 이 바탕을 쓴다. 그쪽은 스타일이 직접 끌어다 쓴다
  await image.clone().toFile(`${CSS_OUT}/seal-base.webp`);
  console.log(`seal-base.webp ${SEAL_SIZE}×${SEAL_SIZE} (먹 ${w}×${h}) ${Math.round(out.size / 1024)}KB`);
}

// ---------------------------------------------------------------- 무공서의 책등

/** 책등 그림의 가로(픽셀). 화면에서 가장 클 때가 51픽셀(2560×1440)이고, 배율 2의 화면에서도 남게 잡는다 */
const SPINE_WIDTH = 128;
/** 이보다 어두운 점이 띠다. 바탕은 순백이고 띠에서 가장 밝은 실도 이보다 어둡다 */
const SPINE_WHITE = 238;
/** 띠의 가장자리에서 안으로 들여 자르는 픽셀. 가장자리의 흰 바탕이 섞인 점을 버린다 */
const SPINE_INSET = 3;

/**
 * 무공서의 책등(book-spine.webp). 실로 꿰맨 표지의 왼쪽 가장자리를 정면에서 본 세로 띠다.
 * 흰 바탕에서 띠만 네모로 잘라 줄인다. 화면은 이것을 무공서 왼쪽 띠의 높이에 맞춰 깔고, 이름은 그 위에 글씨로 적는다.
 * 받은 파일이 WebP였다. 받은 그대로 둔다
 */
async function bookSpine(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/book-spine.webp`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  // 띠가 절반 넘게 차지하는 열과 행만 띠로 본다. 가장자리 밖으로 비어져 나온 실 몇 점에 끌려가지 않는다
  const filled = (count: number, total: number) => count > total / 2;
  const cols: number[] = new Array(width).fill(0);
  const rows: number[] = new Array(height).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] >= SPINE_WHITE) continue;
      cols[x]++;
      rows[y]++;
    }
  }
  const tall = Math.max(...cols);
  const wide = Math.max(...rows);
  const x0 = cols.findIndex((c) => filled(c, tall));
  const x1 = cols.length - 1 - [...cols].reverse().findIndex((c) => filled(c, tall));
  const y0 = rows.findIndex((r) => filled(r, wide));
  const y1 = rows.length - 1 - [...rows].reverse().findIndex((r) => filled(r, wide));
  if (x0 < 0 || y0 < 0) throw new Error('book-spine: 띠가 없다');
  const w = x1 - x0 + 1 - SPINE_INSET * 2;
  const h = y1 - y0 + 1 - SPINE_INSET * 2;
  const outHeight = Math.round((SPINE_WIDTH * h) / w);
  const out = await sharp(`${RAW}/book-spine.webp`)
    .extract({ left: x0 + SPINE_INSET, top: y0 + SPINE_INSET, width: w, height: h })
    .resize(SPINE_WIDTH, outHeight, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 84, effort: 6 })
    .toFile(`${CSS_OUT}/book-spine.webp`);
  console.log(`book-spine.webp ${SPINE_WIDTH}×${outHeight} (띠 ${w}×${h}, 세로가 가로의 ${(h / w).toFixed(2)}배) ${Math.round(out.size / 1024)}KB`);
}

// ---------------------------------------------------------------- 제목의 손글씨

/** 손글씨 제목의 세로(픽셀). 화면에서 가장 클 때가 50픽셀(2560×1440)이고 배율 2의 화면에서도 남게 잡는다 */
const LOGO_HEIGHT = 128;

/**
 * 위쪽 띠의 제목(brand-logo.webp). 붓으로 쓴 '무림 문파' 네 자다.
 * 글씨만 잘라 먹의 짙기를 불투명도로 바꾼다. 화면이 가림판(mask)으로 쓰고 먹빛을 칠한다.
 * 받은 파일이 WebP였다. 받은 그대로 둔다
 */
async function brandLogo(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/brand-logo.webp`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - data[y * width + x]) / (INK_WHITE - INK_BLACK))));
      alpha[y * width + x] = a;
      if (a <= INK_SEEN) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) throw new Error('brand-logo: 먹이 없다');
  x0 = Math.max(0, x0 - INK_PAD);
  y0 = Math.max(0, y0 - INK_PAD);
  x1 = Math.min(width - 1, x1 + INK_PAD);
  y1 = Math.min(height - 1, y1 + INK_PAD);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) rgba[(y * w + x) * 4 + 3] = alpha[(y0 + y) * width + x0 + x];
  }
  const outWidth = Math.round((LOGO_HEIGHT * w) / h);
  const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .resize(outWidth, LOGO_HEIGHT, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 85, alphaQuality: 92, effort: 6 })
    .toFile(`${CSS_OUT}/brand-logo.webp`);
  // 스타일의 .brand-name이 이 가로세로 비율을 적어 둔다. 달라지면 그쪽도 고친다
  console.log(`brand-logo.webp ${outWidth}×${LOGO_HEIGHT} (글씨 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
}

// ---------------------------------------------------------------- 표구 장식, 선계 옥지, 족자 축봉, 재화 옥패, 단추 패

/** 선계 옥지 결의 빛깔. 어두운 결은 짙은 청옥빛, 밝은 자리는 맑은 옥백색이다 */
const JADE_DARK = [36, 68, 60];
const JADE_LIGHT = [245, 252, 249];

/**
 * 선계 옥지(paper-jade.png). 한지(paper.png)와 같은 방식으로 밝기를 펴고 이음매를 없앤 뒤
 * 미세한 청백옥 섬유 결만 투명하게 남긴다
 */
async function jadePaper(): Promise<void> {
  const n = PAPER_TILE;
  const base = sharp(`${RAW}/paper-jade.png`).resize(n, n, { kernel: 'lanczos3' }).greyscale();
  const sharpPixels = await base.clone().blur(0.7).raw().toBuffer();
  const blurPixels = await base.clone().blur(PAPER_FLATTEN).raw().toBuffer();
  const flat = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) flat[i] = sharpPixels[i] / Math.max(1, blurPixels[i]);
  const detail = seamless(seamless(flat, n, false), n, true);

  const rgba = Buffer.alloc(n * n * 4);
  let covered = 0;
  for (let i = 0; i < n * n; i++) {
    const off = (detail[i] - 1) * 100;
    const color = off < 0 ? JADE_DARK : JADE_LIGHT;
    const alpha = Math.min(0.11, Math.max(0, Math.abs(off) - 0.4) * 0.025);
    rgba[i * 4] = color[0];
    rgba[i * 4 + 1] = color[1];
    rgba[i * 4 + 2] = color[2];
    rgba[i * 4 + 3] = Math.round(alpha * 255);
    covered += alpha;
  }
  const info = await sharp(rgba, { raw: { width: n, height: n, channels: 4 } })
    .webp({ quality: 65, alphaQuality: 65, effort: 6 })
    .toFile(`${CSS_OUT}/paper-jade.webp`);
  console.log(`paper-jade.webp ${n}×${n} ${Math.round(info.size / 1024)}KB, 평균 불투명도 ${((covered / (n * n)) * 100).toFixed(1)}%`);
}

/** 표구 모서리 장식 한 변의 크기(픽셀). 화면에서 최대 2rem(약 35~50픽셀)이라 128이면 배율 2.5까지 또렷하다 */
const CORNER_SIZE = 128;

/**
 * 표구 모서리 전통 장식(frame-corners-sheet.png). 왼쪽이 하계 회문, 오른쪽이 선계 운문이다.
 * 먹의 짙기를 불투명도로 바꾸고 각 세계의 빛깔을 입혀 네 모서리 방향(tl, tr, bl, br)으로 낸다
 */
async function frameCorners(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/frame-corners-sheet.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const halfW = Math.floor(width / 2);

  async function extractHalf(xStart: number, xEnd: number, name: string, rgb: readonly [number, number, number], opacity: number): Promise<void> {
    let x0 = xEnd;
    let y0 = height;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < height; y++) {
      for (let x = xStart; x < xEnd; x++) {
        if (data[y * width + x] < INK_WHITE - 10) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
      }
    }
    if (x1 < 0) throw new Error(`frame-corners-sheet: ${name} 먹이 없다`);
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const side = Math.max(w, h);
    const rgba = Buffer.alloc(side * side * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ink = Math.min(1, Math.max(0, (INK_WHITE - data[(y0 + y) * width + (x0 + x)]) / (INK_WHITE - INK_BLACK)));
        const idx = (y * side + x) * 4;
        rgba[idx] = rgb[0];
        rgba[idx + 1] = rgb[1];
        rgba[idx + 2] = rgb[2];
        rgba[idx + 3] = Math.round(ink * opacity * 255);
      }
    }
    const base = sharp(rgba, { raw: { width: side, height: side, channels: 4 } }).resize(CORNER_SIZE, CORNER_SIZE, { kernel: 'lanczos3' });
    const opts = { quality: 85, alphaQuality: 92, effort: 6 } as const;
    const tl = await base.clone().webp(opts).toFile(`${CSS_OUT}/${name}-tl.webp`);
    await base.clone().flop().webp(opts).toFile(`${CSS_OUT}/${name}-tr.webp`);
    await base.clone().flip().webp(opts).toFile(`${CSS_OUT}/${name}-bl.webp`);
    await base.clone().flip().flop().webp(opts).toFile(`${CSS_OUT}/${name}-br.webp`);
    console.log(`${name}-{tl,tr,bl,br}.webp ${CORNER_SIZE}×${CORNER_SIZE} (먹 ${w}×${h}) ${(tl.size / 1024).toFixed(1)}KB`);
  }

  // 하계 회문은 따뜻한 묵갈색, 선계 운문은 고서 금니 빛으로 칠한다
  await extractHalf(0, halfW, 'corner-mortal', [66, 56, 44], 0.62);
  await extractHalf(halfW, width, 'corner-immortal', [156, 120, 44], 0.78);
}

/** 족자 축봉(scroll-rod.png). 투명 여백을 잘라내고 복귀·알림 족자 폭에 맞춰 줄인다 */
async function scrollRod(): Promise<void> {
  const trimmed = sharp(`${RAW}/scroll-rod.png`).trim({ threshold: 10 });
  const meta = await trimmed.clone().toBuffer({ resolveWithObject: true });
  const outW = 640;
  const outH = Math.max(16, Math.round((outW * meta.info.height) / meta.info.width));
  const out = await trimmed.resize(outW, outH, { kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(`${CSS_OUT}/scroll-rod.webp`);
  console.log(`scroll-rod.webp ${outW}×${outH} (원본 ${meta.info.width}×${meta.info.height}) ${(out.size / 1024).toFixed(1)}KB`);
}

/**
 * 재화 도장·옥패 바탕(currency-seals-sheet.png). 왼쪽부터 먹 도장, 은패, 팔각 청옥패, 금박 원패 넷이다.
 * 알파 채널에서 가로 네 덩어리를 찾아 정사각형(96×96)으로 낸다
 */
async function currencySeals(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/currency-seals-sheet.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const colHas = new Uint8Array(width);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        colHas[x] = 1;
        break;
      }
    }
  }
  const spans: [number, number][] = [];
  let inSpan = false;
  let start = 0;
  for (let x = 0; x < width; x++) {
    if (colHas[x] && !inSpan) {
      inSpan = true;
      start = x;
    } else if (!colHas[x] && inSpan) {
      inSpan = false;
      if (x - start > 60) spans.push([start, x - 1]);
    }
  }
  if (inSpan && width - start > 60) spans.push([start, width - 1]);
  const names = ['seal-ink', 'seal-silver', 'seal-jade', 'seal-gold'];
  if (spans.length !== names.length) throw new Error(`currency-seals-sheet: 칸이 ${spans.length}개다`);
  for (let i = 0; i < names.length; i++) {
    const [sx, ex] = spans[i];
    let y0 = height;
    let y1 = -1;
    for (let y = 0; y < height; y++) {
      for (let x = sx; x <= ex; x++) {
        if (data[(y * width + x) * 4 + 3] > 24) {
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      }
    }
    const w = ex - sx + 1;
    const h = y1 - y0 + 1;
    const out = await sharp(`${RAW}/currency-seals-sheet.png`)
      .extract({ left: sx, top: y0, width: w, height: h })
      .resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' })
      .webp({ quality: 88, alphaQuality: 92, effort: 6 })
      .toFile(`${CSS_OUT}/${names[i]}.webp`);
    console.log(`${names[i]}.webp 96×96 (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
  }
}

/**
 * 행동 단추용 목패·옥패 바탕(btn-plaque-sheet.png). 위가 하계 한지 목패, 아래가 선계 옥지 패다.
 * 알파 채널에서 세로 두 덩어리를 잘라 9-slice(border-image)용으로 낸다
 */
async function btnPlaques(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/btn-plaque-sheet.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const rowHas = new Uint8Array(height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        rowHas[y] = 1;
        break;
      }
    }
  }
  const spans: [number, number][] = [];
  let inSpan = false;
  let start = 0;
  for (let y = 0; y < height; y++) {
    if (rowHas[y] && !inSpan) {
      inSpan = true;
      start = y;
    } else if (!rowHas[y] && inSpan) {
      inSpan = false;
      if (y - start > 60) spans.push([start, y - 1]);
    }
  }
  if (inSpan && height - start > 60) spans.push([start, height - 1]);
  const names = ['plaque-mortal', 'plaque-immortal'];
  if (spans.length !== names.length) throw new Error(`btn-plaque-sheet: 패가 ${spans.length}개다`);
  for (let i = 0; i < names.length; i++) {
    const [sy, ey] = spans[i];
    let x0 = width;
    let x1 = -1;
    for (let y = sy; y <= ey; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 24) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
        }
      }
    }
    const w = x1 - x0 + 1;
    const h = ey - sy + 1;
    const outW = 640;
    const outH = Math.round((outW * h) / w);
    const out = await sharp(`${RAW}/btn-plaque-sheet.png`)
      .extract({ left: x0, top: sy, width: w, height: h })
      .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' })
      .webp({ quality: 88, alphaQuality: 92, effort: 6 })
      .toFile(`${CSS_OUT}/${names[i]}.webp`);
    console.log(`${names[i]}.webp ${outW}×${outH} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
  }
}

/**
 * 선계 공법서의 책등(book-spine-immortal.png). 감청·청옥 비단에 금실 오침 제본이다.
 * 하계 책등(bookSpine)과 같은 방식으로 흰 바탕에서 띠만 잘라 줄인다
 */
async function immortalBookSpine(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/book-spine-immortal.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const filled = (count: number, total: number) => count > total / 2;
  const cols: number[] = new Array(width).fill(0);
  const rows: number[] = new Array(height).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] >= SPINE_WHITE) continue;
      cols[x]++;
      rows[y]++;
    }
  }
  const tall = Math.max(...cols);
  const wide = Math.max(...rows);
  const x0 = cols.findIndex((c) => filled(c, tall));
  const x1 = cols.length - 1 - [...cols].reverse().findIndex((c) => filled(c, tall));
  const y0 = rows.findIndex((r) => filled(r, wide));
  const y1 = rows.length - 1 - [...rows].reverse().findIndex((r) => filled(r, wide));
  if (x0 < 0 || y0 < 0) throw new Error('book-spine-immortal: 띠가 없다');
  const w = x1 - x0 + 1 - SPINE_INSET * 2;
  const h = y1 - y0 + 1 - SPINE_INSET * 2;
  const outHeight = Math.round((SPINE_WIDTH * h) / w);
  const out = await sharp(`${RAW}/book-spine-immortal.png`)
    .extract({ left: x0 + SPINE_INSET, top: y0 + SPINE_INSET, width: w, height: h })
    .resize(SPINE_WIDTH, outHeight, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 86, effort: 6 })
    .toFile(`${CSS_OUT}/book-spine-immortal.webp`);
  console.log(`book-spine-immortal.webp ${SPINE_WIDTH}×${outHeight} (띠 ${w}×${h}, 세로가 가로의 ${(h / w).toFixed(2)}배) ${(out.size / 1024).toFixed(1)}KB`);
}

/**
 * 진열판·액자 빈 틀(slot-frame-sheet.png). 왼쪽이 하계 옻칠 목틀, 오른쪽이 선계 청옥 금선 액자다.
 * 9-slice(border-image)용 정사각형(256×256)으로 낸다
 */
async function slotFrames(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/slot-frame-sheet.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const colHas = new Uint8Array(width);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        colHas[x] = 1;
        break;
      }
    }
  }
  const spans: [number, number][] = [];
  let inSpan = false;
  let start = 0;
  for (let x = 0; x < width; x++) {
    if (colHas[x] && !inSpan) {
      inSpan = true;
      start = x;
    } else if (!colHas[x] && inSpan) {
      inSpan = false;
      if (x - start > 100) spans.push([start, x - 1]);
    }
  }
  if (inSpan && width - start > 100) spans.push([start, width - 1]);
  const names = ['slot-mortal', 'slot-immortal'];
  if (spans.length !== names.length) throw new Error(`slot-frame-sheet: 틀이 ${spans.length}개다`);
  for (let i = 0; i < names.length; i++) {
    const [sx, ex] = spans[i];
    let y0 = height;
    let y1 = -1;
    for (let y = 0; y < height; y++) {
      for (let x = sx; x <= ex; x++) {
        if (data[(y * width + x) * 4 + 3] > 24) {
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      }
    }
    const w = ex - sx + 1;
    const h = y1 - y0 + 1;
    const out = await sharp(`${RAW}/slot-frame-sheet.png`)
      .extract({ left: sx, top: y0, width: w, height: h })
      .resize(256, 256, { fit: 'fill', kernel: 'lanczos3' })
      .webp({ quality: 88, alphaQuality: 92, effort: 6 })
      .toFile(`${CSS_OUT}/${names[i]}.webp`);
    console.log(`${names[i]}.webp 256×256 (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
  }
}

/**
 * 절초 컷인 비백(飛白) 먹띠(fx-cutin.png). 순백 바탕의 검은 붓 획을 먹의 짙기=불투명도로 바꿔
 * 무대에서 경지 기운색과 먹빛으로 물들여 쓴다
 */
async function cutinStroke(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/fx-cutin.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = Math.round(255 * Math.min(1, Math.max(0, (INK_WHITE - data[y * width + x]) / (INK_WHITE - INK_BLACK))));
      alpha[y * width + x] = a;
      if (a > INK_SEEN) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error('fx-cutin: 먹 획이 없다');
  x0 = Math.max(0, x0 - INK_PAD);
  y0 = Math.max(0, y0 - INK_PAD);
  x1 = Math.min(width - 1, x1 + INK_PAD);
  y1 = Math.min(height - 1, y1 + INK_PAD);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) rgba[(y * w + x) * 4 + 3] = alpha[(y0 + y) * width + x0 + x];
  }
  const outW = 960;
  const outH = Math.round((outW * h) / w);
  const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .resize(outW, outH, { kernel: 'lanczos3' })
    .webp({ quality: 84, alphaQuality: 92, effort: 6 })
    .toFile(`${OUT}/fx-cutin.webp`);
  console.log(`fx-cutin.webp ${outW}×${outH} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
}

/**
 * 무대 자연 입자 시트(stage-particles-sheet.png). 투명 배경 위아래 두 줄이다.
 * 윗줄 셋은 매화꽃잎 둘·대나무잎 하나(64px), 아랫줄 둘은 날개 올린·내린 수묵 학(128px)이다
 */
async function stageParticles(): Promise<void> {
  const { data, info } = await sharp(`${RAW}/stage-particles-sheet.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const rowHas = new Uint8Array(height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        rowHas[y] = 1;
        break;
      }
    }
  }
  const splitY = gap(Array.from(rowHas, Boolean), Math.round(height * 0.45), Math.round(height * 0.15));
  const rowDefs: { y0: number; y1: number; names: string[]; maxSide: number }[] = [
    { y0: 0, y1: splitY, names: ['fx-petal-0', 'fx-petal-1', 'fx-leaf-0'], maxSide: 64 },
    { y0: splitY, y1: height, names: ['fx-crane-0', 'fx-crane-1'], maxSide: 128 },
  ];
  for (const row of rowDefs) {
    const colHas = new Uint8Array(width);
    for (let x = 0; x < width; x++) {
      for (let y = row.y0; y < row.y1; y++) {
        if (data[(y * width + x) * 4 + 3] > 20) {
          colHas[x] = 1;
          break;
        }
      }
    }
    const spans: [number, number][] = [];
    let inSpan = false;
    let start = 0;
    for (let x = 0; x < width; x++) {
      if (colHas[x] && !inSpan) {
        inSpan = true;
        start = x;
      } else if (!colHas[x] && inSpan) {
        inSpan = false;
        if (x - start > 40) spans.push([start, x - 1]);
      }
    }
    if (inSpan && width - start > 40) spans.push([start, width - 1]);
    if (spans.length !== row.names.length) throw new Error(`stage-particles-sheet: 줄(${row.y0}~${row.y1})에서 ${spans.length}개가 잡혔다`);
    for (let i = 0; i < row.names.length; i++) {
      const [sx, ex] = spans[i];
      let y0 = row.y1;
      let y1 = row.y0;
      for (let y = row.y0; y < row.y1; y++) {
        for (let x = sx; x <= ex; x++) {
          if (data[(y * width + x) * 4 + 3] > 20) {
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      const w = ex - sx + 1;
      const h = y1 - y0 + 1;
      const scale = row.maxSide / Math.max(w, h);
      const outW = Math.max(1, Math.round(w * scale));
      const outH = Math.max(1, Math.round(h * scale));
      const out = await sharp(`${RAW}/stage-particles-sheet.png`)
        .extract({ left: sx, top: y0, width: w, height: h })
        .resize(outW, outH, { kernel: 'lanczos3' })
        .webp({ quality: 88, alphaQuality: 95, effort: 6 })
        .toFile(`${OUT}/${row.names[i]}.webp`);
      console.log(`${row.names[i]}.webp ${outW}×${outH} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
    }
  }
}

/** 메뉴 아이콘 한 장의 한 변(픽셀). 화면에서는 2.125rem(가장 큰 화면에서 50픽셀쯤)으로 놓는다 */
const MENU_ICON_SIZE = 128;
/** 울림 줄 그림의 너비. 징의 칸보다 오른쪽으로 이만큼 넓다. CSS의 .menu-sound::after와 같은 값이다 */
const MENU_WAVES_SPAN = 1.25;

/**
 * 머리 줄 메뉴의 물건 그림(menu-icons-sheet.webp). 투명 배경에 왼쪽부터 펼친 책과 붓(강호 기록), 징(소리), 청동 톱니바퀴(설정)다.
 * 물건마다 몸(가장 큰 덩어리)을 한가운데에 둔 정사각형(128×128)으로 낸다.
 * 징 옆의 울림 줄 세 가닥은 징에 닿지 않는 덩어리라 따로 떼어 낸다(menu-sound-waves). 처음에는 울림 줄까지 한 칸에 넣었는데,
 * 징의 몸만 다른 둘보다 작아지고 왼쪽으로 쏠려서 세 그림의 사이가 달라 보였다(사용자가 짚었다).
 * 울림 줄은 징과 같은 배율로, 징의 칸에서 오른쪽으로만 넓힌 칸에 그려서 화면이 징 위에 그대로 포갠다. 소리를 끄면 울림 줄만 숨긴다
 */
async function menuIcons(): Promise<void> {
  const file = `${RAW}/menu-icons-sheet.webp`;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 24;
  const spans: [number, number][] = [];
  let start = -1;
  for (let x = 0; x <= width; x++) {
    let has = false;
    if (x < width) {
      for (let y = 0; y < height && !has; y++) has = solid(x, y);
    }
    if (has && start < 0) start = x;
    else if (!has && start >= 0) {
      if (x - start > 60) spans.push([start, x - 1]);
      start = -1;
    }
  }
  const names = ['menu-annals', 'menu-sound', 'menu-settings'];
  if (spans.length !== names.length) throw new Error(`menu-icons-sheet: 덩어리가 ${spans.length}개다`);

  // 이어진 덩어리마다 번호를 매기고 크기와 테두리를 잰다. 가장 큰 것이 물건의 몸이다
  type Blob = { size: number; x0: number; x1: number; y0: number; y1: number };
  const label = new Int32Array(width * height);
  const blobs: Blob[] = [{ size: 0, x0: 0, x1: 0, y0: 0, y1: 0 }];
  const stack: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid(x, y) || label[y * width + x]) continue;
      const id = blobs.length;
      const blob: Blob = { size: 0, x0: x, x1: x, y0: y, y1: y };
      blobs.push(blob);
      label[y * width + x] = id;
      stack.push(y * width + x);
      while (stack.length) {
        const at = stack.pop()!;
        const ax = at % width;
        const ay = (at - ax) / width;
        blob.size++;
        blob.x0 = Math.min(blob.x0, ax);
        blob.x1 = Math.max(blob.x1, ax);
        blob.y0 = Math.min(blob.y0, ay);
        blob.y1 = Math.max(blob.y1, ay);
        for (const [nx, ny] of [[ax - 1, ay], [ax + 1, ay], [ax, ay - 1], [ax, ay + 1]]) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          if (!solid(nx, ny) || label[ny * width + nx]) continue;
          label[ny * width + nx] = id;
          stack.push(ny * width + nx);
        }
      }
    }
  }

  /** 원본의 (left, top)에서 w×h만큼을 keep이 고른 덩어리만 남겨 잘라 낸다. 원본 밖은 투명하다 */
  const cut = async (name: string, left: number, top: number, w: number, h: number, keep: (id: number) => boolean, outW: number) => {
    const canvas = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = left + x;
        const sy = top + y;
        if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
        const from = (sy * width + sx) * 4;
        // 덩어리에 들지 못한 옅은 가장자리(번호 0)는 가장 가까운 덩어리를 따르지 않고, 고른 덩어리 곁의 것만 남긴다
        const id = label[sy * width + sx];
        if (id ? !keep(id) : !nearKept(sx, sy, keep)) continue;
        data.copy(canvas, (y * w + x) * 4, from, from + 4);
      }
    }
    const out = await sharp(canvas, { raw: { width: w, height: h, channels: 4 } })
      .resize(outW, MENU_ICON_SIZE, { fit: 'fill', kernel: 'lanczos3' })
      .webp({ quality: 90, alphaQuality: 95, effort: 6 })
      .toFile(`${CSS_OUT}/${name}.webp`);
    console.log(`${name}.webp ${outW}×${MENU_ICON_SIZE} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
  };
  /** 옅은 가장자리 점의 둘레(3픽셀)에 고른 덩어리가 있는가 */
  const nearKept = (x: number, y: number, keep: (id: number) => boolean): boolean => {
    if (data[(y * width + x) * 4 + 3] === 0) return false;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const id = label[ny * width + nx];
        if (id && keep(id)) return true;
      }
    }
    return false;
  };

  for (let i = 0; i < names.length; i++) {
    const [sx, ex] = spans[i];
    const inside = blobs.map((blob, id) => ({ blob, id })).filter(({ blob, id }) => id > 0 && blob.x0 >= sx && blob.x1 <= ex);
    const body = inside.reduce((a, b) => (b.blob.size > a.blob.size ? b : a));
    const { x0, x1, y0, y1 } = body.blob;
    // 몸의 테두리를 한가운데에 둔 정사각형
    const side = Math.max(x1 - x0 + 1, y1 - y0 + 1);
    const left = Math.round((x0 + x1 + 1) / 2 - side / 2);
    const top = Math.round((y0 + y1 + 1) / 2 - side / 2);
    await cut(names[i], left, top, side, side, (id) => id === body.id, MENU_ICON_SIZE);
    if (names[i] !== 'menu-sound') continue;

    // 울림 줄은 셋이다. 수가 다르거나 넓힌 칸을 벗어나면 그림이 달라진 것이니 눈으로 다시 본다
    const waves = inside.filter(({ blob, id }) => id !== body.id && blob.size > 200);
    if (waves.length !== 3) throw new Error(`menu-icons-sheet: 울림 줄이 ${waves.length}개다`);
    const wide = Math.round(side * MENU_WAVES_SPAN);
    const reach = Math.max(...waves.map(({ blob }) => blob.x1));
    if (reach >= left + wide) throw new Error('menu-icons-sheet: 울림 줄이 넓힌 칸을 벗어난다');
    const ids = new Set(waves.map(({ id }) => id));
    await cut('menu-sound-waves', left, top, wide, side, (id) => ids.has(id), Math.round(MENU_ICON_SIZE * MENU_WAVES_SPAN));
  }
}

// ---------------------------------------------------------------- 금박, 제본 실, 구름, 치솟는 획

/** 흰 바탕의 먹 그림을 읽어 먹의 짙기를 불투명도로 바꾼다. white보다 밝으면 바탕이고 INK_BLACK보다 어두우면 온전한 먹이다 */
async function inkSheet(file: string, white = INK_WHITE): Promise<{ alpha: Uint8Array; width: number; height: number }> {
  const { data, info } = await sharp(`${RAW}/${file}`).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) alpha[i] = Math.round(255 * Math.min(1, Math.max(0, (white - data[i]) / (white - INK_BLACK))));
  return { alpha, width, height };
}

/** 참인 칸이 이어진 구간들. join보다 좁은 빈틈은 한 구간으로 본다 */
function runs(filled: boolean[], join = 0): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start = -1;
  let last = -1;
  for (let i = 0; i < filled.length; i++) {
    if (!filled[i]) continue;
    if (start >= 0 && i - last > join + 1) {
      out.push([start, last]);
      start = i;
    }
    if (start < 0) start = i;
    last = i;
  }
  if (start >= 0) out.push([start, last]);
  return out;
}

/** 불투명도만 있는 그림의 한 자리를 잘라 낸다. rgb를 주면 그 빛깔을 입히고 opacity만큼 옅게 한다 */
function cutAlpha(
  sheet: { alpha: Uint8Array; width: number },
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgb: readonly [number, number, number] = [0, 0, 0],
  opacity = 1,
): { rgba: Buffer; w: number; h: number } {
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (y * w + x) * 4;
      rgba[at] = rgb[0];
      rgba[at + 1] = rgb[1];
      rgba[at + 2] = rgb[2];
      rgba[at + 3] = Math.round(sheet.alpha[(y0 + y) * sheet.width + x0 + x] * opacity);
    }
  }
  return { rgba, w, h };
}

/** 금박 타일의 한 변(픽셀). 조각의 변이 곧아서 한지의 결(512)보다 넉넉히 둔다 */
const FLECK_TILE = 768;
/** 금박의 빛깔. 스타일에서 선계의 --gold-trim(#b48a34)이다. 그쪽이 바뀌면 여기도 고친다 */
const FLECK_RGB = [180, 138, 52] as const;
/** 금박의 짙기. 종이 위에 얹는 것이라 반을 넘기지 않는다 */
const FLECK_OPACITY = 0.45;

/**
 * 냉금지의 금박(paper-fleck.png). 흩뿌린 조각을 먹 한 가지로 받았다. 금니 빛을 입혀 낸다. 스타일이 선계의 서랍과 위쪽 띠에 배경 한 층으로 깐다.
 * 가림판으로 쓰면 가상 요소를 종이와 글 사이에 끼워야 해서, 모서리 장식처럼 빛깔을 입혀 둔다.
 * 조각이 가장자리에 걸치지 않게 받아서 그대로 바둑판처럼 이어 붙는다. 걸친 조각이 있으면 이음매에서 잘려 보이므로 멈춘다
 */
async function paperFleck(): Promise<void> {
  const sheet = await inkSheet('paper-fleck.png');
  const { alpha, width, height } = sheet;
  let covered = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = alpha[y * width + x];
      covered += a / 255;
      if (a > INK_SEEN && (x === 0 || y === 0 || x === width - 1 || y === height - 1)) throw new Error(`paper-fleck: 가장자리에 걸친 조각이 있다 (${x},${y})`);
    }
  }
  const { rgba } = cutAlpha(sheet, 0, 0, width - 1, height - 1, FLECK_RGB, FLECK_OPACITY);
  const out = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .resize(FLECK_TILE, FLECK_TILE, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 85, alphaQuality: 92, effort: 6 })
    .toFile(`${CSS_OUT}/paper-fleck.webp`);
  console.log(`paper-fleck.webp ${FLECK_TILE}×${FLECK_TILE} (원본 ${width}×${height}) ${(out.size / 1024).toFixed(1)}KB, 금박이 덮는 넓이 ${((covered / (width * height)) * 100).toFixed(2)}%`);
}

/** 세로 실의 조각을 고를 때 견주는 줄 수 */
const BINDING_MATCH = 10;
/** 세로 실의 조각이 이보다 짧지 않게 한다(픽셀) */
const BINDING_MIN = 96;
/** 땀의 매듭에서 이만큼 떨어진 데부터 세로 실로 본다(픽셀) */
const BINDING_CLEAR = 12;
/** 실의 빛깔. 하계는 먹갈색(1.52.0의 --thread였던 #625443), 선계는 스타일의 금니(--gold-trim, #b48a34)다. 금니가 바뀌면 여기도 고친다 */
const BINDING_TINTS = { mortal: [98, 84, 67], immortal: [180, 138, 52] } as const;

/**
 * 서랍의 제본 실(book-binding.png). 오침안정법의 세로 실 한 줄과 가로 다섯 땀을 먹 한 가지로 받았다.
 * 서랍의 띠는 폭이 좁고 키가 커서 그림 한 장을 늘여 쓸 수 없다. 가운데의 한 땀(book-binding-stitch)과
 * 세로 실의 한 토막(book-binding-thread)을 따로 낸다. 땀은 스타일이 다섯 자리에 놓고 실은 세로로 되풀이한다.
 * 두 조각을 세계의 실 빛깔로 물들여 한 벌씩 낸다(-mortal, -immortal). 서랍의 배경 층으로 쓰려는 것이다.
 * 토막은 꼰 결이 이어지게, 처음 몇 줄과 가장 닮은 줄에서 끊는다. 받은 그림의 위아래 끝에도 가로 실이 하나씩 있어 가로 실이 모두 일곱 줄이다
 */
async function bookBinding(): Promise<void> {
  const sheet = await inkSheet('book-binding.png');
  const { alpha, width, height } = sheet;
  const solid = (x: number, y: number): boolean => alpha[y * width + x] > INK_SEEN;
  const columns: number[] = new Array(width).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (solid(x, y)) columns[x]++;
  // 세로 실: 높이의 3분의 1 넘게 먹이 있는 열
  const threads = runs(columns.map((n) => n > height / 3));
  if (threads.length !== 1) throw new Error(`book-binding: 세로 실이 ${threads.length}줄이다`);
  const [tx0, tx1] = threads[0];
  // 가로 실: 세로 실의 왼쪽에 먹이 있는 줄
  const stitches = runs(
    Array.from({ length: height }, (_, y) => {
      let n = 0;
      for (let x = 0; x < tx0 - BINDING_CLEAR; x++) if (solid(x, y)) n++;
      return n > 3;
    }),
    3,
  );
  if (stitches.length !== 7) throw new Error(`book-binding: 가로 실이 ${stitches.length}줄이다. 위아래 끝의 둘과 다섯 땀을 기다렸다`);
  const span = (y0: number, y1: number): [number, number] => {
    let x0 = width;
    let x1 = -1;
    for (let y = y0; y <= y1; y++) {
      for (let x = 0; x < width; x++) {
        if (!solid(x, y)) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
    }
    return [x0, x1];
  };
  const write = async (name: string, x0: number, y0: number, x1: number, y1: number): Promise<string> => {
    let note = '';
    for (const [world, rgb] of Object.entries(BINDING_TINTS)) {
      const { rgba, w, h } = cutAlpha(sheet, x0, y0, x1, y1, rgb);
      const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 92, effort: 6 }).toFile(`${CSS_OUT}/${name}-${world}.webp`);
      note = `${name}-{mortal,immortal}.webp ${w}×${h} ${(out.size / 1024).toFixed(1)}KB`;
    }
    return note;
  };

  // 가운데 땀. 위아래로는 매듭이 다 들어가게 조금 넉넉히, 좌우로는 먹에 꼭 맞게 자른다
  const [sy0, sy1] = stitches[3];
  const [sx0, sx1] = span(sy0, sy1);
  const stitch = await write('book-binding-stitch', sx0, sy0 - 2, sx1, sy1 + 2);

  // 세로 실의 토막. 가운데 땀과 그 아래 땀 사이에서 고른다
  const from = sy1 + BINDING_CLEAR;
  const limit = stitches[4][0] - BINDING_CLEAR - BINDING_MATCH;
  let best = -1;
  let bestCost = Infinity;
  for (let to = from + BINDING_MIN; to <= limit; to++) {
    let cost = 0;
    for (let k = 0; k < BINDING_MATCH; k++) {
      for (let x = tx0 - 2; x <= tx1 + 2; x++) cost += Math.abs(alpha[(from + k) * width + x] - alpha[(to + k) * width + x]);
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = to;
    }
  }
  if (best < 0) throw new Error('book-binding: 땀 사이가 좁아 세로 실의 토막을 고를 수 없다');
  const [rx0, rx1] = span(from, best - 1);
  const thread = await write('book-binding-thread', rx0, from, rx1, best - 1);

  const top = stitches[0][0];
  const bottom = stitches[6][1];
  const places = stitches.slice(1, 6).map(([a, b]) => ((((a + b) / 2 - top) / (bottom - top)) * 100).toFixed(1) + '%');
  // 스타일의 .ledger가 이 비율들을 적어 둔다. 달라지면 그쪽도 고친다
  console.log(`${stitch} (땀의 자리 ${places.join(', ')}, 세로 실의 한가운데가 땀 너비의 ${(((tx0 + tx1) / 2 - sx0 + 0.5) / (sx1 - sx0 + 1)).toFixed(3)})`);
  console.log(`${thread} (실의 굵기 ${tx1 - tx0 + 1}px, 이음매의 어긋남 ${(bestCost / (BINDING_MATCH * (tx1 - tx0 + 5) * 255) * 100).toFixed(1)}%)`);
}

/** 구름 그림에서 이보다 밝으면 바탕으로 본다. 받은 바탕이 253이었다. 옅게 풀리는 끝을 살리려고 먹 그림(236)보다 높게 잡는다 */
const CLOUD_WHITE = 248;
/** 구름 한 덩이의 가로(픽셀). 무대에서 가장 넓은 안개 띠가 2048×983에서 1,000픽셀쯤이다 */
const CLOUD_WIDTH = 1024;
/** 구름이 있다고 보는 불투명도. 종이의 잡티보다 높다 */
const CLOUD_SEEN = 6;

/**
 * 운해의 구름(fx-cloud-sheet.png). 구름 덩이 셋을 위에서 아래로 놓아 받았다. 위에서부터 fx-cloud-0(낮게 깔린 띠),
 * fx-cloud-1(뭉게 솟은 덩이), fx-cloud-2(성긴 자락)이다. 기운 소용돌이처럼 먹의 농담을 그대로 불투명도로 쓴다.
 * 번진 가장자리가 흐려서 칸으로 덩어리를 찾지 않고, 먹이 없는 가로 띠로 나눈다
 */
async function fxClouds(): Promise<void> {
  const sheet = await inkSheet('fx-cloud-sheet.png', CLOUD_WHITE);
  const { alpha, width, height } = sheet;
  const rows = runs(
    Array.from({ length: height }, (_, y) => {
      for (let x = 0; x < width; x++) if (alpha[y * width + x] > CLOUD_SEEN) return true;
      return false;
    }),
    24,
  );
  if (rows.length !== 3) throw new Error(`fx-cloud-sheet: 구름이 ${rows.length}덩이다. 셋을 기다렸다`);
  for (let i = 0; i < rows.length; i++) {
    let [y0, y1] = rows[i];
    let x0 = width;
    let x1 = -1;
    let peak = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = 0; x < width; x++) {
        const a = alpha[y * width + x];
        if (a <= CLOUD_SEEN) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        peak = Math.max(peak, a);
      }
    }
    x0 = Math.max(0, x0 - INK_PAD);
    y0 = Math.max(0, y0 - INK_PAD);
    x1 = Math.min(width - 1, x1 + INK_PAD);
    y1 = Math.min(height - 1, y1 + INK_PAD);
    const { rgba, w, h } = cutAlpha(sheet, x0, y0, x1, y1);
    const outW = Math.min(CLOUD_WIDTH, w);
    const outH = Math.round((outW * h) / w);
    const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
      .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' })
      .webp({ quality: 80, alphaQuality: 88, effort: 6 })
      .toFile(`${OUT}/fx-cloud-${i}.webp`);
    console.log(`fx-cloud-${i}.webp ${outW}×${outH} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB, 가장 짙은 데의 불투명도 ${((peak / 255) * 100).toFixed(0)}%`);
  }
}

/** 치솟는 획의 세로(픽셀). 무대에서 발밑부터 위 끝까지가 2048×983에서 540픽셀쯤이고, 큰 화면에서도 남게 잡는다 */
const RISE_HEIGHT = 960;

/**
 * 등선의 치솟는 획(stroke-rise.png). 아래에서 눌러 시작해 위로 갈라지며 빠지는 세로 한 획이다.
 * 세운 채로 둔다. 아래가 붓이 시작한 자리라 무대가 아래에서 위로 드러낸다
 */
async function strokeRise(): Promise<void> {
  const sheet = await inkSheet('stroke-rise.png');
  const { alpha, width, height } = sheet;
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] <= INK_SEEN) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) throw new Error('stroke-rise: 먹 획이 없다');
  x0 = Math.max(0, x0 - INK_PAD);
  y0 = Math.max(0, y0 - INK_PAD);
  x1 = Math.min(width - 1, x1 + INK_PAD);
  y1 = Math.min(height - 1, y1 + INK_PAD);
  const { rgba, w, h } = cutAlpha(sheet, x0, y0, x1, y1);
  const outW = Math.round((RISE_HEIGHT * w) / h);
  const out = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .resize(outW, RISE_HEIGHT, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 84, alphaQuality: 92, effort: 6 })
    .toFile(`${OUT}/stroke-rise.webp`);
  console.log(`stroke-rise.webp ${outW}×${RISE_HEIGHT} (원본 ${w}×${h}) ${(out.size / 1024).toFixed(1)}KB`);
}

async function main(): Promise<void> {
  mkdirSync(CSS_OUT, { recursive: true });
  await scene('title');
  await scene('ending');
  for (const name of MOMENT_SCENES) await scene(name);
  await paper();
  await jadePaper();
  await frameCorners();
  await scrollRod();
  await currencySeals();
  await menuIcons();
  await btnPlaques();
  await slotFrames();
  await strokes();
  await inkFx();
  await cutinStroke();
  await stageParticles();
  await slashArcs();
  await auraSwirl();
  await sealBase();
  await bookSpine();
  await immortalBookSpine();
  await brandLogo();
  await paperFleck();
  await bookBinding();
  await fxClouds();
  await strokeRise();
}

void main();
