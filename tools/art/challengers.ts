/** 여섯 도전자 또는 여덟 고수가 한 장에 있다. 경계와 얼굴은 원화 좌표다. */
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

type Mark = [faceX: number, faceY: number, side: number, feetX: number];
type Row = { cuts: (y: number) => number[]; marks: Mark[] };
interface Sheet { split: number; rows: [Row, Row] }

// 머리칼과 옷자락이 옆 칸까지 뻗으므로 각 높이의 투명한 틈을 따라 나눈다.
const sheets: Sheet[] = [
  { split: 605, rows: [
    { cuts: () => [404, 840], marks: [[251,102,115,205],[676,184,109,620],[1065,81,107,1044]] },
    { cuts: y => [y < 870 ? 382 : 394, y < 975 ? 835 : y < 1050 ? 892 : 840],
      marks: [[244,717,124,205],[762,799,102,635],[1080,709,109,1046]] },
  ] },
  { split: 615, rows: [
    { cuts: () => [406, 855], marks: [[222,125,114,213],[700,251,107,617],[1079,117,111,1068]] },
    { cuts: y => [y < 860 ? 402 : 384, y < 1120 ? 862 : 836],
      marks: [[238,728,128,214],[755,835,103,633],[1068,730,110,1042]] },
  ] },
  { split: 590, rows: [
    { cuts: () => [393, 856], marks: [[211,130,110,208],[739,153,116,628],[1084,75,118,1080]] },
    { cuts: y => [y < 940 ? 381 : 401, y < 960 ? 838 : y < 1100 ? 867 : 824],
      marks: [[244,694,129,216],[781,805,112,633],[1077,699,130,1045]] },
  ] },
  { split: 485, rows: [
    { cuts: () => [380, 756, 1136], marks: [[234,94,88,195],[612,101,94,567],[962,77,94,959],[1423,152,99,1349]] },
    { cuts: () => [384, 756, 1126], marks: [[247,612,100,183],[596,592,95,586],[988,580,95,965],[1374,580,95,1356]] },
  ] },
  { split: 506, rows: [
    { cuts: () => [380, 755, 1140], marks: [[222,59,97,196],[605,62,100,590],[1000,71,113,978],[1384,81,108,1374]] },
    { cuts: () => [381, 753, 1143], marks: [[250,582,104,216],[611,587,102,597],[1001,589,107,992],[1397,594,109,1374]] },
  ] },
];

const figures = [];
for (const [i, sheet] of sheets.entries()) {
  const source = i === 4 ? '5-cut' : String(i + 1);
  const { data, info: { width, height } } = await sharp(`art/raw/challengers-${source}.png`)
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [r, row] of sheet.rows.entries()) {
    const start = r === 0 ? 0 : sheet.split;
    const end = r === 0 ? sheet.split : height;
    for (const [col, [cx, cy, side, feet]] of row.marks.entries()) {
      const pixels = Buffer.alloc(width * (end - start) * 4);
      for (let y = start; y < end; y++) {
        const cuts = [0, ...row.cuts(y), width];
        const left = cuts[col];
        data.copy(pixels, ((y - start) * width + left) * 4, (y * width + left) * 4, (y * width + cuts[col + 1]) * 4);
      }
      const file: string = `foe-challenger-${figures.length + 1}.webp`;
      const { data: crop, info } = await sharp(pixels, { raw: { width, height: end - start, channels: 4 } })
        .trim({ threshold: 26 }).raw().toBuffer({ resolveWithObject: true });
      const result = await sharp(crop, { raw: info }).resize({ height: 400, withoutEnlargement: true })
        .webp({ quality: 85, alphaQuality: 95, effort: 5 }).toFile(`public/assets/${file}`);
      const x0 = Math.abs(info.trimOffsetLeft ?? 0);
      const y0 = start + Math.abs(info.trimOffsetTop ?? 0);
      const round = (v: number) => Math.round(v * 1000) / 1000;
      figures.push({
        file, width: result.width, height: result.height, anchorX: round((feet - x0) / info.width),
        face: [round((cx - x0) / info.width), round((cy - y0) / info.height), round(side / info.height)],
      });
      console.log(file, x0, y0, info.width, info.height, result.size);
    }
  }
}
await writeFile('src/stage/challengers.json', '[\n' + figures.map(f => '  ' + JSON.stringify(f)).join(',\n') + '\n]\n');
