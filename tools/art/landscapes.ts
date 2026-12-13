/** 가로 삽화와 맞수 초상. 비무첩과 첫 대면, 강호 기록은 같은 파일을 쓴다. */
import sharp from 'sharp';
import { yardFile, yardHours, yardOriginals } from '../../src/stage/yard-sky';

const sheets = [
  { names: ['album-cover'], width: 960, quality: 86 },
  { names: ['tabs-jewels'], width: 288, quality: 91 },
  { names: ['ending-homecoming'], width: 1800, quality: 88 },
  { names: ['folio-desk'], width: 1200, quality: 83 },
  { names: ['bond-garden', 'bond-hall'], width: 1800, quality: 85 },
  { names: ['zenith-sky', 'zenith-storm'], width: 1720, quality: 86 },
  { names: ['zenith-gate'], width: 880, quality: 88 },
  { names: ['zenith-hero', 'zenith-beyond'], width: 520, quality: 86 },
  { names: ['zenith-cloud', 'zenith-dais'], width: 1380, quality: 84 },
  { names: ['road-mortal', 'road-immortal', 'bout-court', 'bout-heaven'], width: 1200, quality: 84 },
  { names: ['bg-1-narrow'], width: 960, quality: 81 },
  { names: ['manual-breath', 'manual-sword', 'manual-step', 'manual-aegis'], width: 720, quality: 84 },
  { names: ['chapter-sect', 'chapter-halls', 'chapter-heaven'], width: 960, quality: 84 },
  { names: ['title-jianghu', 'title-heaven'], width: 2048, quality: 85 },
  { names: ['title-jianghu-tall', 'title-heaven-tall'], width: 900, quality: 81 },
  { names: ['break-sun', 'break-moon'], width: 1440, quality: 82 },
  { names: ['cave-gate', 'cave-hall', 'cave-root', 'cave-spring'], width: 960, quality: 81 },
  { names: ['war-atlas'], width: 1024, quality: 82 },
  { names: ['reward-aura'], width: 1440, quality: 82 },
  { names: ['rival-king', 'rival-star', 'rival-emperor', 'rival-lord', 'rival-sage', 'rival-yaksha'], width: 560, quality: 84 },
  { names: ['art-phoenix', 'art-dragon'], width: 800, quality: 85 },
  { names: ['cutin-phoenix', 'cutin-dragon'], width: 1200, quality: 87 },
  { names: ['sect-spring', 'sect-summer', 'sect-winter'], width: 960, quality: 82 },
  { names: ['pupil-1', 'pupil-2', 'pupil-3', 'pupil-4'], width: 320, quality: 85 },
  { names: ['works-training', 'works-escort', 'works-seclusion'], width: 800, quality: 82 },
  // 2×2 한 장에 네 아이콘을 넣고 CSS에서 각 칸을 꺼낸다.
  { names: ['resources-mortal', 'resources-heaven', 'actions-crest'], width: 256, quality: 90 },
  { names: ['head-mountains'], width: 1600, quality: 82 },
  { names: ['manual-bound'], width: 400, quality: 83 },
  { names: ['victory-crane'], width: 960, quality: 85 },
  { names: ['practice-valley'], width: 720, quality: 82 },
  { names: ['arena-king', 'arena-star', 'arena-emperor', 'arena-lord', 'arena-sage', 'arena-yaksha'], width: 1800, quality: 84 },
  { names: ['yard-spring', 'yard-summer', 'yard-autumn', 'yard-winter'], width: 1800, quality: 84 },
  { names: ['prosperity-1', 'prosperity-100', 'prosperity-500'], width: 1680, quality: 85 },
];

// 원화마다 위아래로 두 곳씩 들어 있다. 맞닿는 경계를 조금씩 걷는다.
const pairs = { campaign: 5, grotto: 5, atelier: 2 };
const diptychs = [['afterword', 11], ['sect-life', 3], ['festival', 3]] as const;
const only = [...Object.keys(pairs), 'yard', 'yard-sky', 'zenith', 'bond', 'folio', 'ending', 'tabs', 'cutin', 'showdown', 'awakening', 'realms', 'prosperity', 'meditation', 'entrance', 'album', ...diptychs.map(([name]) => name)].find(key => process.argv.includes(`--${key}-only`));
if (!only || only === 'yard-sky') {
  // 각 계절의 기존 배경 한 장은 그대로 둔다. 낮 두 장과 비·밤 두 장이 각각 한 원본이다.
  for (const [file, original] of Object.entries(yardOriginals)) {
    const season = file.slice('yard-'.length, -'.webp'.length);
    const day = yardHours.filter(h => h.id !== original && h.id !== 'rain' && h.id !== 'night');
    for (const [sheet, lights] of [['day', day.map(h => h.id)], ['weather', ['rain','night']]] as const) {
      const source = sharp(`art/raw/yard-sky-${season}-${sheet}.png`);
      for (const [i, light] of lights.entries()) {
        const path = `public/assets/${yardFile(file, light)}`;
        await source.clone().extract({ left: 3, top: 512 * i + 1, width: 1530, height: 510 })
          .webp({ quality: 84, effort: 6 }).toFile(path);
      }
    }
  }
}
for (const [series, count] of diptychs) {
  if (only && only !== series) continue;
  // 후일담은 두 사람씩, 일상과 축제는 두 날씩 묶었다. 연회에서는 큰 전경을 먼저 펼친다.
  for (let sheet = 1; sheet <= count; sheet++) {
    const source = sharp(`art/raw/${series}-${sheet}.png`);
    const { width, height } = await source.metadata();
    const half = Math.floor(height / 2);
    for (let row = 0; row < 2; row++) {
      const n = series === 'afterword' ? (sheet - 1) * 2 + row + 1
        : series === 'festival' && row === 1 ? [5, 4, 6][sheet - 1] : sheet + row * count;
      const scene = source.clone().extract({ left: 0, top: half * row + 3, width, height: half - 6 });
      for (const [prefix, size, quality] of [['', 1240, 86], ['mini-', 280, 80]] as const) {
        await scene.clone().resize(size, size / 2).webp({ quality, effort: 6 })
          .toFile(`public/assets/${series}-${prefix}${n}.webp`);
      }
    }
  }
}
if (!only || only === 'entrance') {
  // 오른쪽을 보는 얼굴의 눈이 왼쪽에서 약 55%에 오도록 머리칼 쪽 여백을 덜어 낸다.
  const left = [184, 171, 145, 184, 184, 184, 184, 184, 184, 169, 184, 184, 184, 151, 184, 184];
  const winds = ['dust', 'bamboo', 'feather', 'lotus', 'thunder', 'tide'];
  for (let i = 0; i < 6; i++) {
    const sheet = sharp(`art/raw/entrance-${i + 1}.png`);
    const master = i < 4;
    for (let j = 0; j < (master ? 4 : 3); j++) {
      const n = i * 4 + j;
      const file = master ? `foe-master-${n + 1}.webp` : `foe-wind-${winds[(i - 4) * 3 + j]}.webp`;
      const crop = master
        ? { left: (j % 2) * 836 + left[n], top: Math.floor(j / 2) * 470 + 5, width: 644, height: 460 }
        : { left: j * 724, top: 0, width: 724, height: 724 };
      const info = await sheet.clone().extract(crop).resize(master ? 560 : 384)
        .webp({ quality: 87, effort: 5 }).toFile(`public/assets/${file}`);
      console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
if (!only || only === 'meditation') {
  // 삼류부터 도겁까지 한 장에 네 자세, 진선은 단독 원화다. 옷 번호와 달리 경지 순으로 쓴다.
  for (let i = 0; i < 5; i++) {
    const sheet = sharp(`art/raw/meditation-${i + 1}.png`);
    const { width, height } = await sheet.metadata();
    const n = i === 4 ? 1 : 2;
    for (let j = 0; j < n * n; j++) {
      const file = `meditation-${i * 4 + j}.webp`;
      const tile = await sheet.clone().extract({
        left: (j % n) * width / n, top: Math.floor(j / n) * height / n, width: width / n, height: height / n,
      }).png().toBuffer();
      const info = await sharp(tile).trim({ background: '#00000000', threshold: 15 }).resize({ height: 400 })
        .webp({ quality: 88, effort: 6 }).toFile(`public/assets/${file}`);
      console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
if (!only || only === 'realms') {
  // 경지 번호는 연대기 낙관과 같다. 삼류(입문)와 연기(등선)는 별개 장면이다.
  const sheets = [[1, 2, 3], [4, 5, 6], [7, 9, 10], [11, 12, 13], [14, 15, 16]];
  for (const [i, realms] of sheets.entries()) {
    const sheet = sharp(`art/raw/realm-rise-${i + 1}.png`);
    const { width, height } = await sheet.metadata();
    for (const [j, realm] of realms.entries()) {
      const file = `break-realm-${realm}.webp`;
      const top = Math.round(height * j / 3) + 4;
      const bottom = Math.round(height * (j + 1) / 3) - 4;
      const info = await sheet.clone().extract({ left: 0, top, width, height: bottom - top })
        .resize(1200, 400).webp({ quality: 86, effort: 6 }).toFile(`public/assets/${file}`);
      console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
if (!only || only === 'awakening') {
  // 강호와 선계 각 네 장. 색이 맞닿는 경계의 위아래 두 줄을 덜어 낸다.
  for (const [i, prefix] of ['manual-', 'manual-heaven-'].entries()) {
    const sheet = sharp(`art/raw/awakening-${i + 1}.png`);
    const { width, height } = await sheet.metadata();
    const names = ['breath', 'sword', 'step', 'aegis'];
    const band = height / names.length;
    for (const [j, name] of names.entries()) {
      const file = `${prefix}${name}-awake.webp`;
      const info = await sheet.clone().extract({ left: 0, top: j * band + 2, width, height: band - 4 })
        .resize(720, 240).webp({ quality: 88, effort: 6 }).toFile(`public/assets/${file}`);
      console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
if (!only || only === 'showdown') {
  // 위아래의 경계를 덜고 원화 한 장에서 세 결전의 눈빛을 각각 꺼낸다.
  for (const [i, ids] of [['king', 'star', 'emperor'], ['lord', 'sage', 'yaksha']].entries()) {
    const sheet = sharp(`art/raw/showdown-${i + 1}.png`);
    const { width, height } = await sheet.metadata();
    const band = Math.floor(height / ids.length);
    for (const [j, id] of ids.entries()) {
      const file = `showdown-${id}.webp`;
      const info = await sheet.clone().extract({ left: 0, top: j * band + 4, width, height: band - 8 })
        .resize(960, 312).webp({ quality: 88, effort: 6 }).toFile(`public/assets/${file}`);
      console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
if (!only || only === 'tabs') {
  // 선계의 공법서 원본은 같은 높이로 쌓인 네 장이다. 경계가 번지지 않게 한 줄씩 걷는다.
  const source = sharp('art/raw/immortal-manuals.png');
  const { width, height } = await source.metadata();
  const names = ['breath', 'sword', 'step', 'aegis'];
  const band = height / names.length;
  for (const [index, name] of names.entries()) {
    const file = `manual-heaven-${name}.webp`;
    const info = await source.clone().extract({ left: 0, top: index * band + 1, width, height: band - 2 })
      .resize({ width: 720, withoutEnlargement: true }).webp({ quality: 85, effort: 6 })
      .toFile(`public/assets/${file}`);
    console.log(`${file} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
  }
}
if (!only || only === 'folio') {
  // 기념화 원본은 펼쳐 볼 때만 요청한다.
  for (let i = 1; i <= 5; i++) {
    const page = sharp(`art/raw/folio-painting-${i}.png`);
    for (const width of [360, 1800]) {
      const name = width === 360 ? 'mini' : 'painting';
      await page.clone().resize({ width, withoutEnlargement: true }).webp({ quality: width === 360 ? 81 : 86, effort: 6 })
        .toFile(`public/assets/folio-${name}-${i}.webp`);
    }
  }
  const sets = { mortal: ['wood', 'silver', 'crimson'], heaven: ['jade', 'imperial', 'lock'] };
  for (const [world, names] of Object.entries(sets)) {
    const row = sharp(`art/raw/folio-seals-${world}.png`);
    const { width, height } = await row.metadata();
    const side = Math.floor(width / names.length);
    for (const [i, name] of names.entries()) {
      const cell = await row.clone().extract({ left: i * side, top: 0, width: side, height }).png().toBuffer();
      await sharp(cell).resize({ width: 216 }).webp({ quality: 89, effort: 6 })
        .toFile(`public/assets/folio-${name}.webp`);
    }
  }
}
// 원화의 투명한 틈으로 자른 다음 각 발밑까지 남겨 같은 지면에 세운다.
if (!only || only === 'bond') {
  const disciple = sharp('art/raw/bond-disciple.png');
  for (let i = 0; i < 2; i++) {
    const half = await disciple.clone().extract({ left: i * 768, top: 0, width: 768, height: 1024 }).png().toBuffer();
    await sharp(half).trim({ threshold: 4 }).resize({ height: 450 })
      .webp({ quality: 86, effort: 6 }).toFile(`public/assets/bond-disciple-${i}.webp`);
  }
  for (const name of ['form-1', 'form-2', 'form-3', 'steward']) {
    const person = name === 'steward';
    const file = `art/raw/bond-${name}.png`;
    const { width, height } = await sharp(file).metadata();
    const edges = person ? [0, 627, width] : [0, 512, 1028, width];
    const middle = person ? 620 : 548;
    for (let row = 0; row < 2; row++) {
      // 성체가 도약할 때 꼬리 끝의 불꽃은 왼쪽 칸으로 살짝 넘어온다.
      if (name === 'form-3') edges[1] = row ? 505 : 463;
      for (let col = 0; col < edges.length - 1; col++) {
        const cell = await sharp(file).extract({
          top: row ? middle : 0, left: edges[col], width: edges[col + 1] - edges[col],
          height: row ? height - middle : middle,
        }).png().toBuffer();
        const index = row * (edges.length - 1) + col;
        await sharp(cell).trim({ threshold: 4 }).resize({ height: person ? 510 : index === 0 ? 470 : 290, withoutEnlargement: true })
          .webp({ quality: 86, effort: 6 }).toFile(`public/assets/bond-${name}-${index}.webp`);
      }
    }
  }
}
for (const [group, count] of Object.entries(pairs)) {
  if (only && only !== group) continue;
  for (let i = 0; i < count; i++) {
    const source = sharp(`art/raw/${group}-lands-${i + 1}.png`);
    const { width, height } = await source.metadata();
    const half = Math.floor(height / 2);
    for (let row = 0; row < 2; row++) {
      const name = `${group}-land-${i * 2 + row + 1}`;
      const info = await source.clone().extract({ left: 0, top: row * half + 3, width, height: half - 6 })
        .resize({ width: 1440, withoutEnlargement: true })
        .webp({ quality: 84, effort: 6 })
        .toFile(`public/assets/${name}.webp`);
      console.log(`${name}.webp ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  }
}
for (const { names, width, quality } of sheets) {
  for (const name of names) {
    if (only && !name.startsWith(`${only}-`)) continue;
    const info = await sharp(`art/raw/${name}.png`)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toFile(`public/assets/${name}.webp`);
    console.log(`${name}.webp ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
  }
}
