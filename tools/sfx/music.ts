/**
 * 받은 음악(audio/raw의 bgm-세계-번호)을 크기를 맞춰 public/assets/music에 넣는다.
 * 음악은 쉬어 가며 한 곡씩 튼다. 이어 붙지 않아도 되므로 처음과 끝만 다듬는다.
 * 앞뒤의 빈 소리를 잘라 내고, 끝을 흐리고, 들리는 크기(EBU R128의 통합 음량)를 같게 맞춰 두 채널의 MP3로 저장한다.
 * 받은 파일에 붙어 온 표지 그림은 뺀다.
 * ffmpeg이 깔려 있어야 한다.
 * 실행: npm run sfx (효과음, 환경음에 이어서 돈다)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { WORLDS, type World } from '../../src/music-names';

const RAW = 'audio/raw';
const OUT = 'public/assets/music';
const EXTENSIONS = ['wav', 'mp3', 'ogg', 'm4a', 'aac', 'flac', 'webm', 'aiff'];
/** 맞추는 크기(LUFS). 받은 것은 -19에서 -16 사이다. 게임에서의 크기는 src/music.ts가 정한다 */
const LOUDNESS = -20;
/** 가장 큰 순간이 이보다 커지지 않게 누른다(dBFS) */
const CEILING = -1.5;
/** 이보다 작은 소리(dB)는 빈 소리로 보고 앞뒤에서 잘라 낸다 */
const SILENCE = -60;
/** 끝을 흐리는 시간(초). 울림이 남은 채로 끝나는 곡이 있다 */
const FADE_OUT = 3;
/** 처음을 흐리는 시간(초). 첫 음이 뚝 튀어나오지 않을 만큼만 */
const FADE_IN = 0.03;
/** MP3의 비트레이트 */
const BITRATE = '112k';

function ffmpeg(args: string[]): string {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' });
  if (run.error) throw new Error('ffmpeg을 실행할 수 없다. 먼저 깔아야 한다');
  if (run.status !== 0) throw new Error(run.stderr.split('\n').slice(-6).join('\n'));
  return run.stderr;
}

/** 파일의 통합 음량(LUFS)과 길이(초)를 잰다. 거름 줄을 주면 그것을 거친 뒤의 것을 잰다 */
function measure(file: string, filter = ''): { loudness: number; seconds: number } {
  const log = ffmpeg(['-i', file, '-vn', '-af', `${filter ? `${filter},` : ''}ebur128`, '-f', 'null', '-']);
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(log.slice(log.lastIndexOf('Summary:')))?.[1]);
  // 거른 뒤의 길이는 마지막 진행 줄에 적힌다
  const times = [...log.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  const last = times[times.length - 1];
  if (!Number.isFinite(loudness) || !last) throw new Error(`${file}: 소리의 크기를 읽지 못했다`);
  return { loudness, seconds: Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]) };
}

/** 앞뒤의 빈 소리를 잘라 내는 거름 줄. 뒤쪽은 뒤집어서 자른 뒤 다시 뒤집는다 */
const TRIM = (() => {
  const cut = `silenceremove=start_periods=1:start_threshold=${SILENCE}dB:start_silence=0.02`;
  return `aresample=44100,${cut},areverse,${cut},areverse`;
})();

if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });

const tracks: Record<World, { file: string; seconds: number }[]> = { mortal: [], immortal: [] };
const found = existsSync(RAW) ? readdirSync(RAW).sort() : [];
for (const world of WORLDS) {
  const sources = found.filter((f) => new RegExp(`^bgm-${world}-\\d+\\.(${EXTENSIONS.join('|')})$`, 'i').test(f));
  for (const source of sources) {
    const input = `${RAW}/${source}`;
    const before = measure(input, TRIM);
    const gain = LOUDNESS - before.loudness;
    const output = source.replace(/\.[^.]+$/, '.mp3').toLowerCase();
    const fadeAt = Math.max(0, before.seconds - FADE_OUT);
    ffmpeg([
      '-y',
      '-i',
      input,
      '-vn',
      '-map_metadata',
      '-1',
      '-af',
      [
        TRIM,
        `afade=t=in:d=${FADE_IN}`,
        `afade=t=out:st=${fadeAt.toFixed(2)}:d=${FADE_OUT}`,
        `volume=${gain.toFixed(2)}dB`,
        `alimiter=limit=${(10 ** (CEILING / 20)).toFixed(4)}:level=disabled`,
      ].join(','),
      '-ac',
      '2',
      '-c:a',
      'libmp3lame',
      '-b:a',
      BITRATE,
      `${OUT}/${output}`,
    ]);
    const after = measure(`${OUT}/${output}`);
    tracks[world].push({ file: output, seconds: Math.round(after.seconds * 10) / 10 });
    console.log(
      `${output}: ${before.seconds.toFixed(1)}초, ${before.loudness.toFixed(1)} LUFS → ${after.loudness.toFixed(1)} LUFS, ${(statSync(`${OUT}/${output}`).size / 1024 / 1024).toFixed(2)}MB`,
    );
  }
  if (sources.length === 0) console.log(`${world}: 받은 곡이 없다. 그 세계에서는 음악이 나지 않는다`);
}

writeFileSync('src/music.json', `${JSON.stringify({ tracks }, null, 2)}\n`);
