/**
 * 환경음. 무대의 배경을 따라 바람과 물소리 같은 것이 계속 깔린다.
 * 받은 파일은 25초에서 30초다. 끝과 처음을 겹쳐 넘기며 되풀이해서 이음매가 들리지 않게 한다.
 * 배경이 바뀌면 전의 소리가 잦아드는 동안 새 소리가 올라온다.
 */
import manifest from './ambience.json';
import { AMBIENCES, type AmbienceName } from './ambience-names';

export { AMBIENCES, type AmbienceName };

/** 무대의 배경음과 후일담은 한 번에 하나만 재생한다. */
export type AmbienceTrack = AmbienceName | `afterword-${number}`;
function isPrint(track: AmbienceTrack): track is `afterword-${number}` {
  return track.startsWith('afterword-');
}

/** 가공 스크립트가 적어 둔 환경음 파일. 받지 않은 것은 없다 */
const FILES: Partial<Record<AmbienceName, string>> = manifest.files;

/** 되풀이할 때 끝과 처음을 겹치는 시간(초) */
export const LOOP_OVERLAP = 2.5;
/** 환경음이 바뀔 때 넘어가는 시간(초) */
const SWITCH_SECONDS = 3;
/** 이만큼(초) 앞의 것까지 미리 걸어 둔다 */
const AHEAD_SECONDS = 4;
/** 걸어 둘 것이 있는지 살피는 간격(밀리초) */
const TICK_MS = 1000;
/**
 * 환경음마다의 크기. 가공할 때 들리는 크기를 같게 맞춰 두었으므로 여기서 차이를 둔다.
 * 귀로 맞춘 값이 아니다. 풀벌레는 귀가 예민한 높은 소리라 조금 줄이고, 구름 위의 바람은 가장 오래 듣는 소리라 조금 줄였다.
 */
const GAIN: Record<AmbienceName, number> = { hill: 1, cloud: 0.9, night: 0.8, storm: 1 };

/**
 * 겹쳐 넘길 때의 크기 곡선. 올라오는 쪽과 내려가는 쪽의 힘을 더하면 언제나 1이다.
 * 바람 같은 소리는 앞뒤가 서로 닮지 않아서, 곧은 줄로 넘기면 가운데에서 소리가 꺼진다.
 */
export function fadeCurves(steps = 64): { rise: Float32Array; fall: Float32Array } {
  const rise = new Float32Array(steps);
  const fall = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    rise[i] = Math.sin((t * Math.PI) / 2);
    fall[i] = Math.cos((t * Math.PI) / 2);
  }
  return { rise, fall };
}

/** 겹치는 시간. 소리가 아주 짧으면 그 길이의 3분의 1까지만 겹친다 */
export function overlapFor(seconds: number): number {
  return Math.min(LOOP_OVERLAP, seconds / 3);
}

/**
 * 소리를 한 번 건다. at에 시작해서 올라오고, 끝나기 전에 내려간다.
 * 다음 것을 걸 때를 돌려준다. 그때 다음 것이 올라오기 시작해서 이것이 내려가는 것과 겹친다.
 */
export function playOnce(ctx: BaseAudioContext, buffer: AudioBuffer, out: AudioNode, at: number, firstPrint = false): { source: AudioBufferSourceNode; next: number } {
  const overlap = overlapFor(buffer.duration);
  const { rise, fall } = fadeCurves();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const amp = ctx.createGain();
  // 걸어 둔 때가 오기 전에는 소리가 없다
  amp.gain.value = 0;
  // 첫 장에서만 짧게 올려 종소리의 첫 박자를 살린다. 두 번째부터는 평소처럼 겹친다.
  amp.gain.setValueCurveAtTime(rise, at, firstPrint ? Math.min(.2, overlap) : overlap);
  amp.gain.setValueCurveAtTime(fall, at + buffer.duration - overlap, overlap);
  source.connect(amp).connect(out);
  source.start(at);
  source.onended = () => amp.disconnect();
  return { source, next: at + buffer.duration - overlap };
}

/** 깔려 있는 소리 하나 */
interface Bed {
  name: AmbienceTrack;
  request: AbortController;
  /** 이 소리 전체의 크기. 바뀔 때 올리고 내린다 */
  gain: GainNode;
  buffer: AudioBuffer | null;
  sources: AudioBufferSourceNode[];
  /** 다음 것을 걸 때(오디오 시계). 아직 시작하지 않았으면 0 */
  next: number;
  /** 잦아드는 중이다. 더 걸지 않는다 */
  leaving: boolean;
}

export class Ambience {
  private want: AmbienceTrack | null = null;
  private bed: Bed | null = null;
  private timer = 0;
  private retry = 0;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
  ) {}

  /** 지금 깔려 있는 소리. 없으면 null */
  current(): AmbienceTrack | null {
    return this.bed && this.bed.buffer ? this.bed.name : null;
  }

  /** 깔 소리를 정한다. null이면 잦아들고 멈춘다. fade는 앞의 소리가 잦아드는 시간(초)이다 */
  set(name: AmbienceTrack | null, fade = SWITCH_SECONDS): void {
    const wanted = name && (isPrint(name) || FILES[name]) ? name : null;
    if (wanted === this.want) return;
    this.want = wanted;
    if (this.bed) {
      const turning = isPrint(this.bed.name) || (wanted && isPrint(wanted));
      this.leave(this.bed, turning ? Math.min(.16, fade) : fade);
    }
    this.bed = null;
    window.clearInterval(this.timer);
    window.clearTimeout(this.retry);
    if (!wanted) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.out);
    const bed: Bed = { name: wanted, gain, buffer: null, sources: [], next: 0, leaving: false, request: new AbortController() };
    this.bed = bed;
    // 한꺼번에 여러 장을 넘기면 마지막 장의 소리만 받는다.
    if (isPrint(wanted)) this.retry = window.setTimeout(() => void this.load(bed), 120);
    else void this.load(bed);
  }

  private async load(bed: Bed, retryDelay = 1000): Promise<void> {
    try {
      const file = isPrint(bed.name) ? `afterword/amb-${bed.name.slice('afterword-'.length)}.mp3` : `ambience/${FILES[bed.name]}`;
      const response = await fetch(`${import.meta.env.BASE_URL}assets/${file}`, { signal: bed.request.signal });
      if (!response.ok) throw new Error(String(response.status));
      if (bed.leaving) return;
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      // 받는 사이에 다른 소리로 바뀌었으면 틀지 않는다
      if (bed.leaving) return;
      bed.buffer = buffer;
      const now = this.ctx.currentTime;
      bed.gain.gain.setValueAtTime(0, now);
      if (isPrint(bed.name)) bed.gain.gain.linearRampToValueAtTime(1, now + .2);
      else bed.gain.gain.linearRampToValueAtTime(GAIN[bed.name], now + SWITCH_SECONDS);
      bed.next = now + 0.05;
      this.tick();
      this.timer = window.setInterval(() => this.tick(), TICK_MS);
    } catch {
      if (!bed.leaving) this.retry = window.setTimeout(() => void this.load(bed, Math.min(60_000, retryDelay * 2)), retryDelay);
    }
  }

  /** 곧 끝날 것의 뒤를 이을 것을 미리 걸어 둔다 */
  private tick(): void {
    const bed = this.bed;
    if (!bed || !bed.buffer || bed.leaving) return;
    const now = this.ctx.currentTime;
    // 탭이 가려졌다 돌아오면 걸 때가 지나 있다. 지금부터 다시 건다
    if (bed.next < now) bed.next = now + 0.05;
    while (bed.next < now + AHEAD_SECONDS) {
      const { source, next } = playOnce(this.ctx, bed.buffer, bed.gain, bed.next, isPrint(bed.name) && !bed.sources.length);
      bed.sources.push(source);
      source.addEventListener('ended', () => {
        bed.sources = bed.sources.filter((s) => s !== source);
      });
      bed.next = next;
    }
  }

  /** 잦아들게 하고, 다 잦아들면 멈춘다 */
  private leave(bed: Bed, fade: number): void {
    bed.leaving = true;
    bed.request.abort();
    if (!bed.buffer) {
      bed.gain.disconnect();
      return;
    }
    const now = this.ctx.currentTime;
    bed.gain.gain.cancelScheduledValues(now);
    bed.gain.gain.setValueAtTime(bed.gain.gain.value, now);
    bed.gain.gain.linearRampToValueAtTime(0, now + fade);
    window.setTimeout(
      () => {
        for (const source of bed.sources) {
          try {
            source.stop();
          } catch {
            // 이미 멈춘 것은 둔다
          }
        }
        bed.sources = [];
        bed.gain.disconnect();
        bed.buffer = null;
      },
      fade * 1000 + 200,
    );
  }
}
