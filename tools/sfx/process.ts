/**
 * 받은 효과음(audio/raw)을 게임에서 쓰는 길이와 크기로 가공해 public/assets/sfx에 넣는다.
 * 앞뒤의 빈 소리를 잘라 내고, 길면 끝을 줄여 흐리고, 크기를 맞춰 MP3로 저장한다.
 * 파일 이름은 소리의 이름이다(gong.wav). 같은 소리를 여러 벌 받았으면 번호를 붙인다(hit-1.wav, hit-2.wav).
 * ffmpeg이 깔려 있어야 한다.
 * 실행: npm run sfx
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { PATCHES, type Patch } from '../../src/sfx-names';

const RAW = 'audio/raw';
const OUT = 'public/assets/sfx';
const EXTENSIONS = ['wav', 'mp3', 'ogg', 'm4a', 'aac', 'flac', 'webm', 'aiff'];
/** 소리마다 남기는 가장 긴 길이(초). 생성 도구는 대개 필요한 것보다 길게 준다 */
const LIMIT: Record<Patch, number> = {
  tap: 0.35,
  hit: 0.6,
  ult: 1.5,
  gong: 5,
  bigGong: 8.5,
  bell: 2.4,
  chime: 1.6,
  drum: 1.6,
  pluck: 2.6,
  note: 2,
  thud: 1,
};
/**
 * 본소리 앞에 작은 소리가 먼저 나는 파일이 있다. 그대로 두면 누른 뒤에 소리가 늦게 난다.
 * 여기에 적은 소리는 가장 큰 순간보다 이만큼(dB) 작은 데까지만 남기고 그 앞을 잘라 낸다.
 * 받은 현 한 번(note)은 본소리 앞에 0.2초쯤 작은 소리가 붙어 있었다.
 */
const LEAD_WITHIN: Partial<Record<Patch, number>> = { note: 16 };
/** 가장 큰 순간을 이 크기(dBFS)에 맞춘다. 소리마다의 크기는 게임 쪽에서 정한다 */
const PEAK = -2;
/** 가장 큰 순간보다 이만큼(dB) 넘게 작은 소리는 빈 소리로 보고 앞뒤에서 잘라 낸다. 작게 녹음된 파일도 꼬리가 남는다 */
const SILENCE = 46;

function ffmpeg(args: string[]): string {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' });
  if (run.error) throw new Error('ffmpeg을 실행할 수 없다. 먼저 깔아야 한다');
  if (run.status !== 0) throw new Error(run.stderr.split('\n').slice(-6).join('\n'));
  return run.stderr;
}

/**
 * 앞뒤의 빈 소리를 자르고 길이를 맞추는 거름 줄. 뒤쪽은 뒤집어서 자른 뒤 다시 뒤집는다.
 * start와 end는 앞과 뒤에서 이보다 작은 소리를 잘라 내는 기준(dB)이다.
 */
function shape(limit: number, start: number, end: number): string {
  const trim = (threshold: number) => `silenceremove=start_periods=1:start_threshold=${threshold.toFixed(1)}dB:start_silence=0.004`;
  // 징처럼 오래 우는 소리는 길게 흐려야 끝이 뚝 끊기지 않는다
  const fade = Math.min(2, limit * 0.3);
  return [
    'aformat=channel_layouts=mono',
    'aresample=44100',
    trim(start),
    'areverse',
    trim(end),
    'areverse',
    `atrim=0:${limit}`,
    // 소리의 가운데에서 잘라 냈을 때 딱 소리가 나지 않게 맨 앞을 아주 짧게 올린다
    'afade=t=in:st=0:d=0.003',
    // 길이를 넘겨 잘린 소리만 끝이 뚝 끊긴다. 끝을 흐려 둔다. 짧은 소리에는 영향이 없다
    `afade=t=out:st=${(limit - fade).toFixed(3)}:d=${fade.toFixed(3)}`,
  ].join(',');
}

function peakOf(file: string, filter: string): number {
  const log = ffmpeg(['-i', file, '-af', `${filter},volumedetect`, '-f', 'null', '-']);
  const found = /max_volume: (-?[\d.]+) dB/.exec(log);
  if (!found) throw new Error(`${file}: 소리의 크기를 읽지 못했다`);
  return Number(found[1]);
}

function duration(file: string): number {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  return Math.round(Number(out.trim()) * 1000) / 1000;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const files: Partial<Record<Patch, string[]>> = {};
const raw = existsSync(RAW) ? readdirSync(RAW).sort() : [];
const unknown: string[] = [];
for (const name of raw) {
  const match = /^([A-Za-z]+)(?:-(\d+))?\.([a-z0-9]+)$/.exec(name);
  if (!match || !EXTENSIONS.includes(match[3])) {
    if (!name.startsWith('.')) unknown.push(name);
    continue;
  }
  const patch = PATCHES.find((p) => p.toLowerCase() === match[1].toLowerCase());
  if (!patch) {
    unknown.push(name);
    continue;
  }
  const source = `${RAW}/${name}`;
  // 먼저 가장 큰 순간의 크기를 재서 빈 소리의 기준을 잡는다
  const loudest = peakOf(source, 'aformat=channel_layouts=mono');
  const filter = shape(LIMIT[patch], loudest - (LEAD_WITHIN[patch] ?? SILENCE), loudest - SILENCE);
  const gain = PEAK - peakOf(source, filter);
  const out = `${patch}${match[2] ? `-${match[2]}` : ''}.mp3`;
  ffmpeg(['-y', '-i', source, '-af', `${filter},volume=${gain.toFixed(2)}dB`, '-c:a', 'libmp3lame', '-q:a', '4', `${OUT}/${out}`]);
  (files[patch] ??= []).push(out);
  console.log(`${name} → ${out}  ${duration(`${OUT}/${out}`)}초  ${(statSync(`${OUT}/${out}`).size / 1024).toFixed(1)}KB  크기 ${gain >= 0 ? '+' : ''}${gain.toFixed(1)}dB`);
}

writeFileSync('src/sfx.json', `${JSON.stringify({ files }, null, 2)}\n`);
const missing = PATCHES.filter((p) => !files[p]);
if (unknown.length > 0) console.log(`이름을 알 수 없어 건너뛴 파일: ${unknown.join(', ')}`);
console.log(missing.length > 0 ? `파일이 없어 합성음으로 나는 소리: ${missing.join(', ')}` : '모든 소리가 파일로 난다');
