/**
 * 받은 환경음(audio/raw의 amb-이름)을 크기를 맞춰 public/assets/ambience에 넣는다.
 * 환경음은 무대의 배경을 따라 계속 깔리는 소리다. 길이는 받은 그대로 두고, 게임이 끝과 처음을 겹쳐 넘기며 되풀이한다.
 * 그래서 앞뒤를 자르거나 흐리지 않는다. 들리는 크기(EBU R128의 통합 음량)만 같게 맞추고 두 채널의 MP3로 저장한다.
 * ffmpeg이 깔려 있어야 한다.
 * 실행: npm run sfx (효과음에 이어서 돈다)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { AMBIENCES, type AmbienceName } from '../../src/ambience-names';

const RAW = 'audio/raw';
const OUT = 'public/assets/ambience';
const EXTENSIONS = ['wav', 'mp3', 'ogg', 'm4a', 'aac', 'flac', 'webm', 'aiff'];
/** 맞추는 크기(LUFS). 받은 것은 -45에서 -25까지 제각각이다. 게임에서의 크기는 src/ambience.ts가 정한다 */
const LOUDNESS = -24;
/** 가장 큰 순간이 이보다 커지지 않게 누른다(dBFS). 천둥처럼 크기가 크게 오르내리는 소리가 있다 */
const CEILING = -1.5;
/** MP3의 비트레이트. 바람과 물소리는 이 정도면 충분하다 */
const BITRATE = '96k';

function ffmpeg(args: string[]): string {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' });
  if (run.error) throw new Error('ffmpeg을 실행할 수 없다. 먼저 깔아야 한다');
  if (run.status !== 0) throw new Error(run.stderr.split('\n').slice(-6).join('\n'));
  return run.stderr;
}

/** 파일의 통합 음량(LUFS), 음량의 폭(LU), 길이(초)를 잰다 */
function measure(file: string): { loudness: number; range: number; seconds: number } {
  const log = ffmpeg(['-i', file, '-af', 'ebur128', '-f', 'null', '-']);
  const summary = log.slice(log.lastIndexOf('Summary:'));
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
  const range = Number(/LRA:\s+(-?[\d.]+) LU/.exec(summary)?.[1]);
  const time = /Duration: (\d+):(\d+):([\d.]+)/.exec(log);
  if (!Number.isFinite(loudness) || !time) throw new Error(`${file}: 소리의 크기를 읽지 못했다`);
  return { loudness, range, seconds: Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3]) };
}

if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });

const files: Partial<Record<AmbienceName, string>> = {};
const found = existsSync(RAW) ? readdirSync(RAW).sort() : [];
for (const name of AMBIENCES) {
  const source = found.find((f) => new RegExp(`^amb-${name}\\.(${EXTENSIONS.join('|')})$`, 'i').test(f));
  if (!source) continue;
  const input = `${RAW}/${source}`;
  const before = measure(input);
  const gain = LOUDNESS - before.loudness;
  const output = `amb-${name}.mp3`;
  ffmpeg([
    '-y',
    '-i',
    input,
    '-af',
    `aresample=44100,volume=${gain.toFixed(2)}dB,alimiter=limit=${(10 ** (CEILING / 20)).toFixed(4)}:level=disabled`,
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    BITRATE,
    `${OUT}/${output}`,
  ]);
  const after = measure(`${OUT}/${output}`);
  files[name] = output;
  console.log(
    `${name}: ${source} ${before.seconds.toFixed(1)}초, ${before.loudness.toFixed(1)} LUFS(폭 ${before.range.toFixed(1)}) → ${after.loudness.toFixed(1)} LUFS, ${Math.round(statSync(`${OUT}/${output}`).size / 1024)}KB`,
  );
}

const missing = AMBIENCES.filter((name) => !files[name]);
if (missing.length > 0) console.log(`받지 않은 환경음: ${missing.join(', ')}. 그 배경에서는 소리가 없다`);
writeFileSync('src/ambience.json', `${JSON.stringify({ files }, null, 2)}\n`);
