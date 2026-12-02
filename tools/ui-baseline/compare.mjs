import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [before, after] = process.argv.slice(2);
if (!before || !after) throw Error('기준 폴더와 다시 잰 폴더를 차례로 지정한다.');
const read = async (dir, size) => JSON.parse(await readFile(join(dir, size, 'layout.json'), 'utf8'));
const union = (a, b) => new Set([...Object.keys(a), ...Object.keys(b)]);
let mismatches = 0;
let maxDelta = 0;
let boxes = 0;
let states = 0;

function mismatch(path, a, b) {
  if (mismatches < 20) console.error(path, a, '→', b);
  mismatches++;
}

// 사각형 좌표는 1 CSS px까지 허용한다. 글자 크기, 글자, 줄 수, 요소의 유무는 일치해야 한다.
function compare(path, a, b) {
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
if (mismatches) process.exitCode = 1;
