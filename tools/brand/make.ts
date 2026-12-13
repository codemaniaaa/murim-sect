/**
 * 아이콘과 공유 그림을 만든다.
 * - public/favicon.svg: 브라우저 탭의 낙관
 * - public/icon-192.png, icon-512.png: 홈 화면에 놓이는 낙관
 * - public/icon-maskable-512.png: 기기가 둥글게나 네모나게 잘라 쓰는 낙관. 가장자리까지 인주로 채운다
 * - public/apple-touch-icon.png: iOS의 홈 화면
 * - public/og.jpg: 주소를 공유할 때 보이는 그림. 강호의 가로 표지에 제목을 올린다
 * 글자는 글꼴에서 뽑아 둔 윤곽선(glyphs.json)으로 그린다. 글꼴이 없는 곳에서도 같은 모양이 나온다.
 * 실행: npm run brand
 */
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'public';
/** 인주, 한지, 먹. 화면의 색과 같다 */
const SEAL = '#b3261e';
const PAPER = '#f2ede0';
const INK = '#0e121a';

interface Glyphs {
  wu: { d: string; box: [number, number, number, number] };
  title: { d: string; width: number };
  hanja: { d: string; width: number };
}
const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8')) as Glyphs;

/** 武를 한 변이 size인 네모의 가운데에 놓는다. fill은 글자가 네모에서 차지하는 비율이다 */
function wu(size: number, fill: number, color = PAPER): string {
  const [x1, y1, x2, y2] = glyphs.wu.box;
  const scale = (size * fill) / Math.max(x2 - x1, y2 - y1);
  const dx = size / 2 - ((x1 + x2) / 2) * scale;
  const dy = size / 2 - ((y1 + y2) / 2) * scale;
  return `<path transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)}) scale(${scale.toFixed(4)})" fill="${color}" d="${glyphs.wu.d}"/>`;
}

/** 낙관의 가장자리를 손으로 찍은 것처럼 조금 거칠게 한다 */
const ROUGH = `<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>`;

/** 탭의 낙관. 작게 보이므로 거칠게 하지 않는다 */
function favicon(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" rx="10" fill="${SEAL}"/>${wu(64, 0.66)}</svg>\n`;
}

/** 홈 화면의 낙관. 모서리가 둥글고 바깥은 비어 있다 */
function icon(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${ROUGH}</defs><g filter="url(#rough)"><rect x="20" y="20" width="472" height="472" rx="72" fill="${SEAL}"/><rect x="50" y="50" width="412" height="412" rx="46" fill="none" stroke="${PAPER}" stroke-opacity="0.45" stroke-width="5"/></g>${wu(512, 0.58)}</svg>`;
}

/** 가장자리까지 채운 낙관. 기기가 잘라 내도 글자가 남도록 가운데 60% 안에 둔다 */
function maskable(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${SEAL}"/>${wu(512, 0.5)}</svg>`;
}

/** 오른쪽 산문을 비워 두고 가로 표지의 왼쪽에 붓글씨와 낙관, 한자를 모은다. */
function ogOverlay(width: number, height: number): string {
  const center = width * 0.265;
  const size = 170;
  const scale = size / 1000;
  const titleWidth = glyphs.title.width * scale;
  const x = center - titleWidth / 2 - 24;
  const baseline = height / 2 + 8;
  const seal = 50;
  const hanjaSize = 24;
  const hanjaScale = hanjaSize / 1000;
  const hanjaWidth = (glyphs.hanja.width - 700) * hanjaScale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${INK}" stop-opacity="0.4"/>
      <stop offset="0.58" stop-color="${INK}" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    ${ROUGH}
  </defs>
  <rect width="${width}" height="${height}" fill="url(#shade)"/>
  <rect x="12" y="12" width="${width - 24}" height="${height - 24}" fill="none" stroke="#f4cf8b" stroke-opacity="0.52"/>
  <g transform="translate(${x.toFixed(1)} ${baseline}) scale(${scale})">
    <path d="${glyphs.title.d}" fill="#000" fill-opacity="0.8" filter="url(#glow)" transform="translate(0 30)"/>
    <path d="${glyphs.title.d}" fill="#fff"/>
  </g>
  <g transform="translate(${(x + titleWidth + 14).toFixed(1)} ${baseline - seal + 8})">
    <svg width="${seal}" height="${seal}" viewBox="0 0 512 512"><g filter="url(#rough)"><rect x="20" y="20" width="472" height="472" rx="56" fill="${SEAL}"/></g>${wu(512, 0.62)}</svg>
  </g>
  <path d="M${center - 180} ${baseline + 70}h88m184 0h88" stroke="#f4cf8b" stroke-opacity="0.6"/>
  <g transform="translate(${(center - hanjaWidth / 2).toFixed(1)} ${baseline + 79}) scale(${hanjaScale})">
    <path d="${glyphs.hanja.d}" fill="#000" fill-opacity="0.75" filter="url(#glow)"/>
    <path d="${glyphs.hanja.d}" fill="#f4cf8b"/>
  </g>
</svg>`;
}

async function png(svg: string, size: number, file: string, flatten = false): Promise<void> {
  let image = sharp(Buffer.from(svg), { density: 72 * (size / 512) * 2 }).resize(size, size);
  if (flatten) image = image.flatten({ background: SEAL });
  await image.png({ compressionLevel: 9 }).toFile(`${OUT}/${file}`);
  console.log(`${file} ${size}×${size}`);
}

async function main(): Promise<void> {
  writeFileSync(`${OUT}/favicon.svg`, favicon());
  console.log('favicon.svg');
  await png(icon(), 192, 'icon-192.png');
  await png(icon(), 512, 'icon-512.png');
  await png(maskable(), 512, 'icon-maskable-512.png', true);
  await png(maskable(), 180, 'apple-touch-icon.png', true);

  // 공유 그림에는 진행이 보이지 않도록 첫 산문을 쓴다.
  const width = 1200;
  const height = 630;
  const art = await sharp('art/raw/title-jianghu.png').resize(width, height, { fit: 'cover', position: 'centre' }).toBuffer();
  await sharp(art)
    .composite([{ input: Buffer.from(ogOverlay(width, height)) }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(`${OUT}/og.jpg`);
  console.log(`og.jpg ${width}×${height}`);
}

void main();
