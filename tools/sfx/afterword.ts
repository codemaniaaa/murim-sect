/**
 * 감상창 환경음. 무대에서 쓰는 네 녹음에 그림마다 다른 물방울, 바람, 종의 배음을 섞는다.
 * 브라우저에서 소리마다 타이머를 돌리지 않도록 여기서 미리 두 채널로 굽는다.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fireworks } from '../../src/stage/festival';

const rate = 32000;
const duration = 20;
const frames = rate * duration;
const tau = 2 * Math.PI;
const out = 'public/assets/afterword';
const pcm = ['-f', 'f32le', '-ar', String(rate), '-ac', '2'];

function run(args: string[], input?: Buffer) {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', args, { input, maxBuffer: 24 * 1024 * 1024 });
  if (r.error) throw r.error;
  const log = r.stderr.toString();
  if (r.status !== 0) throw new Error(log.slice(-850));
  return { data: r.stdout, log };
}

function measure(data: Buffer, raw: boolean) {
  const { log } = run([...(raw ? pcm : []), '-i', 'pipe:0', '-af', 'ebur128', '-f', 'null', '-'], data);
  const loudness = /I:\s*(-?[\d.]+) LUFS/.exec(log.slice(log.lastIndexOf('Summary:')));
  if (!loudness) throw new Error(log.slice(-500));
  return Number(loudness[1]);
}

const sources = new Map<string, Float32Array>();
function recording(name: string) {
  if (!sources.has(name)) {
    const { data } = run(['-v', 'error', '-i', `public/assets/ambience/amb-${name}.mp3`, ...pcm, 'pipe:1']);
    sources.set(name, new Float32Array(data.buffer, data.byteOffset, data.length / 4));
  }
  return sources.get(name)!;
}

function render(id: number) {
  const mix = new Float32Array(frames * 2);
  let seed = id * 17137;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;

  function layer(at: number, seconds: number, pan: number, sample: (t: number) => number) {
    const left = Math.sqrt(1 - pan);
    const right = Math.sqrt(1 + pan);
    const start = Math.round(at * rate);
    const count = Math.min(frames - start, Math.round(seconds * rate));
    for (let i = 0; i < count; i++) {
      const f = (start + i) * 2;
      const s = sample(i / rate);
      mix[f] += s * left;
      mix[f + 1] += s * right;
    }
  }

  function air(name: 'hill' | 'cloud' | 'night' | 'storm', volume: number, speed = 1) {
    const src = recording(name);
    // 녹음마다 다른 위치에서 시작한다. 20초 길이 안에서 녹음의 끝을 넘기지 않는다.
    const offset = Math.floor(random() * (src.length / 2 - frames * speed - 1));
    for (let i = 0; i < frames; i++) {
      const pos = offset + i * speed;
      const k = Math.floor(pos);
      const frac = pos - k;
      for (let c = 0; c < 2; c++) {
        const index = k * 2 + c;
        mix[i * 2 + c] += (src[index] + frac * (src[index + 2] - src[index])) * volume;
      }
    }
  }

  // 두 저역 통과 필터의 차를 써서 낮은 바람부터 잔 빗줄기까지 서로 다른 대역을 만든다.
  function hiss(at: number, seconds: number, pan: number, low: number, high: number, gain: number, waves = 0) {
    const a = 1 - Math.exp(-tau * low / rate);
    const b = 1 - Math.exp(-tau * high / rate);
    let fast = 0, slow = 0;
    const phase = random() * tau;
    layer(at, seconds, pan, t => {
      const n = random() * 2 - 1;
      fast += (n - fast) * b;
      slow += (n - slow) * a;
      const envelope = waves ? .68 + .29 * Math.sin(tau * t / waves + phase) + .12 * Math.sin(2.7 * t + phase)
        : Math.sin(Math.PI * t / seconds) ** 2;
      return (fast - slow) * gain * envelope;
    });
  }
  function wind(freq: number, high: number, gain: number, waves: number) {
    for (const pan of [-.9, .9]) hiss(0, duration, pan, freq, high, gain, waves * (.9 + random() * .2));
  }
  function note(at: number, hz: number, decay: number, gain: number, pan: number, rise = 0, attack = .006) {
    layer(at, decay * 7, pan, t => gain * (1 - Math.exp(-t / attack)) * Math.exp(-t / decay) *
      Math.sin(tau * hz * (t + rise * (t - .035 * (1 - Math.exp(-t / .035))))));
  }
  function bell(at: number, hz: number, gain: number, pan: number, decay: number) {
    for (const [ratio, level, length] of [[1,1,1],[1.006,.4,.8],[2.02,.42,.75],[2.73,.2,.55],[4.08,.09,.23]]) {
      note(at, hz * ratio, decay * length, gain * level, pan);
      note(at + .18, hz * ratio, decay * length, gain * level * .15, -pan);
    }
  }
  function shower(count: number, pitch: number, volume: number) {
    for (let i = 0; i < count; i++) {
      const at = random() * duration;
      const pan = random() * 1.8 - .9;
      const hz = pitch * (.65 + random() * 1.3);
      const gain = volume * (.18 + random() ** 3);
      hiss(at, .016, pan, 600, 5800, gain * 1.7);
      note(at + .004, hz, .013 + random() * .022, gain, pan, .52, .001);
    }
  }
  function leaves(count: number, gain: number) {
    for (let i = 0; i < count; i++) {
      const at = random() * duration, pan = random() * 1.6 - .8;
      for (let j = 0; j < 12; j++) hiss(at + random() * .5, .03 + random() * .19, pan, 1400, 6700, random() * gain);
    }
  }
  function embers(count: number) {
    for (let i = 0; i < count; i++) hiss(random() * duration, .005 + random() * .04, random() - .5, 180, 4000, .03 + random() * .09);
  }
  function birds(at: number, hz: number, pan: number) {
    note(at, hz, .055, .032, pan, .32, .025);
    note(at + .18, hz * 1.32, .08, .028, pan, -.32, .023);
    note(at + .45, hz, .072, .022, pan, .18, .02);
  }

  function drum(at: number, pan: number, strength: number) {
    note(at, 139, .19, .1 * strength, pan, -.22);
    note(at, 276, .09, .05 * strength, pan, -.14);
    hiss(at, .09, pan, 150, 1460, .16 * strength);
  }
  function cups(at: number, pan: number) {
    hiss(at, .032, pan, 450, 4700, .122);
    bell(at, 1170 + random() * 170, .024, pan, .104);
    note(at + .032, 2840, .065, .014, pan, 0, .002);
  }

  switch (id) {
    case 1: // 적풍객의 주막과 장부를 닦는 소리
      air('night', .33); wind(60, 420, .16, 4); embers(170);
      for (const t of [1.2,1.67,6.2,11.8,12.3]) hiss(t,.42,.45,360,2800,.095);
      break;
    case 2: // 삿갓과 물 위에 떨어지는 비
      air('night', .09); wind(240, 6100, .105, 7); wind(45, 570, .17, 3.4);
      shower(680, 1160, .032); shower(88, 460, .056);
      break;
    case 3:
      air('hill', .56,.92); leaves(29,.052); wind(250, 1700, .066, 5);
      for (const t of [1,1.36,2.38,13.6]) note(t,344,.055,.083,-.3,-.23);
      break;
    case 4:
      air('night', .69,.96); wind(85, 490, .09, 4.5); embers(48);
      bell(3.2,909,.023,.42,.56); bell(11.8,766,.02,-.5,.55);
      break;
    case 5:
      air('hill',.4,1.05); leaves(16,.04);
      for (const t of [1,1.32,2.02,3.41,4.13,10.5,10.83,11.6,12.97,13.7]) {
        note(t,126,.14,.097,.37,-.11); note(t,282,.066,.044,-.2);
        hiss(t,.085,.3,160,1250,.16);
      }
      break;
    case 6:
      air('cloud',.49,1.1); wind(350, 2600, .05, 6); leaves(9,.026);
      birds(2.1,1870,-.56); birds(12.5,1660,.49);
      break;
    case 7:
      air('cloud',.36,.75); wind(66, 600, .24, 5);
      for (const t of [.6,5.5,10.7,15.1]) hiss(t,4.2,.5,350,3900,.13);
      for (const t of [1.2,2.04,6.8,12.3]) hiss(t,.34,-.48,1700,3600,.08);
      break;
    case 8:
      air('hill',.53); leaves(17,.035);
      for (const t of [1.12,1.49,7.6,12.7,13.45]) bell(t,1320,.036,.23,.34);
      break;
    case 9:
      air('hill',.42,.83); leaves(39,.062); wind(120,900,.085,7);
      for (const t of [1.5,2.36,7.3,13.4]) { hiss(t,.35,.3,90,1180,.22); note(t+.24,105,.063,.13,.35,-.32); }
      break;
    case 10:
      air('hill',.32,1.03); wind(90,1900,.19,4); wind(1200,5600,.05,7);
      shower(255,700,.041); birds(4.1,2110,-.38);
      break;
    case 11:
      air('hill',.49,.8); wind(90,520,.13,7);
      bell(.85,171,.088,.4,1.68); bell(5.1,513,.037,-.65,1.13);
      break;
    case 12:
      air('night',.57,.81); embers(210); wind(85,520,.126,5); leaves(15,.032);
      break;
    case 13:
      air('cloud',.4,.8); wind(200,1200,.089,4);
      for (const t of [.95,1.64,2.21,11.2,11.87]) hiss(t,.52,.4,400,4500,.094);
      break;
    case 14:
      air('cloud',.49,1.05); wind(50,390,.08,6);
      for (const t of [1.28,1.48,2.77,8.53,12.05,12.31]) {
        note(t,538,.037,.088,.08); note(t,1290,.023,.042,.12); hiss(t,.025,0,390,1900,.17);
      }
      break;
    case 15:
      air('cloud',.4,.94); wind(38,230,.19,5.6);
      for (const t of [1.3,4.9,9.2,14.4]) {
        note(t,330,.75,.042,.35,.6,.095); bell(t+.21,1046,.017,-.48,.78);
      }
      break;
    case 16:
      air('cloud',.54); birds(2.8,1350,-.51); birds(14.3,1480,.48);
      for (const t of [1.1,6.87,7.11,12.6]) bell(t,783,.041,.38,.18);
      break;
    case 17:
      air('hill',.55,1.07); wind(175,2100,.064,6); leaves(40,.031);
      birds(1.45,1420,.56); birds(5.3,1830,-.27); birds(11.4,1640,.55);
      break;
    case 18:
      air('cloud',.37,.72); wind(42,300,.25,4.6); embers(301);
      for (const t of [.62,5.7,11.32]) hiss(t,1.83,-.66,110,2100,.071);
      break;
    case 19:
      air('cloud',.57,.88); wind(160,1400,.061,4.6);
      for (const t of [.71,4.5,9.15,13.32]) {
        note(t,199,.27,.05,.48,.24,.18); hiss(t,.72,.3,420,1300,.085);
      }
      break;
    case 20:
      air('storm',.53,.89); wind(31,160,.3,4);
      for (const t of [1.49,6.1,13.04]) hiss(t,.69,.32,800,5100,.067);
      break;
    case 21:
      air('hill',.24,.88); wind(80,1050,.13,3); shower(470,490,.047); shower(130,1380,.022);
      break;
    case 22:
      air('cloud',.44,.74); wind(52,280,.19,7);
      bell(1.43,392,.034,.58,1.46); bell(5.3,587,.019,-.41,1); bell(13,294,.03,.49,1.17);
      break;
    case 23: // 처마 끝에 등을 달 때 흔들리는 풍경과 종이
      air('night',.57); leaves(16,.042);
      for (const at of [.7, 6.1, 14.4]) {
        hiss(at,.54,-.35,500,3100,.056);
        bell(at+.35,880,.021,.29,.62);
        bell(at+.67,1174,.016,.4,.48);
      }
      break;
    case 24: // 산문 아래를 지나가는 북장단
      air('night',.56,.88); wind(86,490,.109,5); embers(70);
      for (let i=0; i<5; i++) {
        const at = .56+i*3.6, pan = .6-.29*i;
        drum(at,pan,.9); drum(at+.6,pan,.58); drum(at+.92,pan,.43);
        drum(at+1.8,pan,.7); drum(at+2.4,pan,.45);
        bell(at+1.2,587,.016,-pan,.36);
      }
      break;
    case 25: // 연등을 띄운 여울
      air('night',.48,.86); wind(120,1150,.12,4); shower(172,510,.044);
      bell(2.7,493.88,.018,.56,1.12); bell(13.5,329.63,.024,-.44,1.3);
      break;
    case 26: // 저 멀리 들리는 연회 현악과 양옆 밥상의 잔
      air('night',.37,.79); wind(95,540,.126,5); embers(90);
      for (const [i,hz] of [294,440,494,587,494,440,330,294,392,330,294].entries()) {
        const at = .65 + i*1.6;
        note(at,hz,.42,.045,-.35,-.007);
        note(at,hz*2.006,.26,.018,-.31);
        note(at+.09,hz,.63,.014,.6);
        if (i%2 === 0) drum(at,.24,.55);
        cups(at+.33+random(),random()-.5);
      }
      break;
    case 27:
      air('night',.44,.94); wind(88,580,.085,3); embers(150);
      for (const at of [.85,5.8,12.2,16.9]) {
        cups(at,-.28); cups(at+.13,.34); cups(at+.39,.57);
        hiss(at+.91,.63,-.55,230,1600,.063);
      }
      break;
    case 28: // 산 너머 불꽃을 따라 늦게 들리는 울림과 잔불 소리
      air('night',.48,.84); wind(60,420,.105,6);
      for (const [time,x,,size] of fireworks) {
        const at = time + .16, pan = x/140-1, k = size/26;
        note(at,106,.31,.12*k,pan,-.35);
        hiss(at,.22,pan,58,535,.6*k);
        hiss(at+.12,1.32,-pan*.6,36,195,.45*k);
        for (let j=0; j<65; j++) hiss(at+.18+random()**2*1.1,.04,pan*.7+random()*.6-.3,410,4100,.085*k*random());
      }
      break;
    default: throw new Error('그림 번호를 찾지 못했다.');
  }
  return mix;
}

mkdirSync(out, { recursive: true });
for (let id = process.argv.includes('--festival-only') ? 23 : 1; id <= 28; id++) {
  const mix = render(id);
  const input = Buffer.from(mix.buffer);
  const volume = measure(input, true);
  let peak = 0;
  for (const n of mix) peak = Math.max(peak, Math.abs(n));
  const scale = Math.min(.74 / peak, 10 ** ((-26 - volume) / 20));
  for (let i = 0; i < mix.length; i++) mix[i] *= scale;
  const { data } = run(['-v', 'error', ...pcm, '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', 'pipe:1'], input);
  const measured = measure(data, false);
  if (!Number.isFinite(measured) || Math.abs(measured + 26) > 2) throw new Error(`${id}번 음량 ${measured} LUFS`);
  writeFileSync(`${out}/amb-${id}.mp3`, data);
  console.log(`감상창 ${id} · ${measured} LUFS · ${data.length}바이트`);
}
