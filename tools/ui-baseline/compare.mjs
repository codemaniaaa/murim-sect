import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [before, after] = process.argv.slice(2);
if (!before || !after) throw Error('기준 폴더와 다시 잰 폴더를 차례로 지정한다.');
const edition = process.argv.includes('--edition-change')
  ? JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version + '판'
  : null;
const read = async (dir, size) => JSON.parse(await readFile(join(dir, size, 'layout.json'), 'utf8'));
const union = (a, b) => new Set([...Object.keys(a), ...Object.keys(b)]);
let mismatches = 0;
let maxDelta = 0;
let boxes = 0;
let states = 0;
let editionChanges = 0;
/** 판 번호를 적은 칸의 경로. 칸은 글의 폭을 따르므로 번호가 바뀌면 칸의 너비도 함께 달라진다. */
const editionBoxes = new Set();
const isEdition = run => Array.isArray(run) && run.length === 2 && /^\d+\.\d+\.\d+판$/.test(run[1]?.[0] ?? '');

function mismatch(path, a, b) {
  if (mismatches < 20) console.error(path, a, '→', b);
  mismatches++;
}

// 사각형 좌표는 1 CSS px까지 허용한다. 글자 크기, 글자, 줄 수, 요소의 유무는 일치해야 한다.
function compare(path, a, b) {
  if (edition && a?.boxes && a?.textRuns) {
    for (const [key, run] of Object.entries(a.textRuns)) if (isEdition(run)) editionBoxes.add(path + '/boxes/' + key + '/2');
  }
  if (editionBoxes.has(path)) return;
  // 판을 올리면 숫자 자체의 인쇄 폭이 달라진다. 번호 칸과 한 줄의 시작점·높이는 계속 잰다.
  if (edition && path.includes('/title/textRuns/') && Array.isArray(a) && Array.isArray(b) &&
      a.length === 2 && b.length === 2 && /^\d+\.\d+\.\d+판$/.test(a[0]) && b[0] === edition && a[0] !== b[0] &&
      a[1]?.length === 4 && b[1]?.length === 4 && b[1][2] > 0) {
    for (const index of [0, 1, 3]) compare(path + '/번호/' + index, a[1][index], b[1][index]);
    editionChanges++;
    return;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    const delta = Math.abs(a - b);
    maxDelta = Math.max(maxDelta, delta);
    if (delta > 1) mismatch(path, a, b);
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const key of union(a, b)) {
      if (key === 'image') continue;
      compare(path + '/' + key, a[key], b[key]);
    }
  } else if (a !== b) mismatch(path, a, b);
}

const sizes = await readdir(before);
for (const size of sizes) {
  const reference = await read(before, size);
  const candidate = await read(after, size);
  compare(size + '/환경', [reference.viewport.join('x'), String(reference.devicePixelRatio), reference.chrome, reference.ignoreDefaultArgs],
    [candidate.viewport.join('x'), String(candidate.devicePixelRatio), candidate.chrome, candidate.ignoreDefaultArgs]);
  compare(size, reference.states, candidate.states);
  states += Object.keys(reference.states).length;
  for (const state of Object.values(reference.states)) boxes += Object.keys(state.boxes).length;
}
for (const size of await readdir(after)) if (!sizes.includes(size)) mismatch('새 화면 크기', null, size);
console.log(`상태 ${states}건 · 요소 사각형 ${boxes}개 · 최대 차이 ${maxDelta.toFixed(3)} CSS px · 불일치 ${mismatches}건`);
if (editionChanges) console.log(`한 줄 판 번호를 ${edition}으로 갱신한 화면 ${editionChanges}건`);
if (mismatches) process.exitCode = 1;
