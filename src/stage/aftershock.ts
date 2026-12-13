import type { HitWeight } from './juice';
import type { DuelInk, Technique } from './technique';
type Ink = (name: DuelInk | 'stroke-ring', color: string) => HTMLCanvasElement | null;

// 접점은 타격 순간의 무대 너비에 대한 비율이다. 인물이 물러설 때 잔상이 끌려가지 않는다.
export type Strike = {
  born: number;
  to: number;
} & ({ weight: 'finisher' } | {
  weight: 'light' | 'heavy';
  from: number;
  turn: number;
  style: Technique;
  counter: boolean;
});

const gold = { dark: '#753116', sand: '#af6941', rim: '#ffb631', core: '#fff8ce' };
const jade = { dark: '#0c3954', sand: '#497996', rim: '#40ede2', core: '#eaffff' };
type Colors = typeof gold;
const duration = { light: 275, heavy: 398, finisher: 464 };

/** 세기는 타격의 판정을 따른다. 이전 프레임이나 난수에 기대지 않아 멈춤과 저주사율에서도 같은 자리에 그린다. */
export function aftershockFrame(age: number, weight: HitWeight) {
  const life = duration[weight];
  if (age < 0 || age >= life) return null;
  const t = age / life;
  const strong = weight !== 'light';
  const final = weight === 'finisher';
  const spread = 1 - (1 - t) ** 3;
  return {
    t, spread,
    trail: final ? 0 : Math.min(1, age / 48) * Math.max(0, 1 - age / 245) ** 1.3,
    dust: Math.min(1, age / 65) * (1 - t) ** 1.45 * (strong ? .86 : .42),
    wave: strong ? Math.min(1, age / 32) * (1 - t) ** 1.7 : 0,
    radius: (final ? 180 : strong ? 124 : 74) * spread,
    chips: final ? 15 : strong ? 9 : 0,
  };
}
type Frame = NonNullable<ReturnType<typeof aftershockFrame>>;

/** 지면을 튀어 오른 조각은 첫 착지 뒤 높이와 수평 속도를 잃는다. */
export function chipAt(index: number, t: number) {
  const side = index % 2 ? -1 : 1;
  const flight = .42 + ((index * 11 + 4) % 15) * .024;
  const first = Math.min(1, t / flight);
  const bounce = Math.min(1, Math.max(0, t - flight) / (flight * .3));
  // 같은 중력에서 정점의 높이는 비행 시간의 제곱에 비례한다.
  const height = 110 * flight * flight;
  const speed = 88 + index * 47 % 143;
  return {
    x: side * (33 + index * 13 % 17 + speed * flight * (first + .14 * bounce)),
    y: -4 * height * (first * (1 - first) + .09 * bounce * (1 - bounce)),
    angle: side * (index + first * 5 + bounce),
    alpha: Math.min(1, t * 16) * (1 - bounce) * (1 - t * .55),
  };
}

// 한쪽 끝이 좁아지는 검기, 겹친 바람벽, 서로 감기는 기공. 공방을 가리지 않게 두 인물 뒤에 남긴다.
function drawEcho(ctx: CanvasRenderingContext2D, hit: Exclude<Strike, { weight: 'finisher' }>, span: number,
  frame: Frame, colors: Colors, ink: Ink) {
  if (frame.trail <= 0 || span < 48) return;
  const f = frame.spread;
  const bend = Math.min(1, span / 118);
  ctx.save();
  ctx.translate(0, -92);
  ctx.scale(1, hit.turn);
  ctx.lineJoin = 'round';
  const distance = span - Math.min(span * .38, hit.counter ? 76 : 43);
  const start = (hit.counter ? 10 : -10) * hit.turn;
  const shade = ctx.createLinearGradient(-distance, 0, 0, 0);
  shade.addColorStop(0, colors.dark + '00');
  shade.addColorStop(.37, colors.dark);
  shade.addColorStop(1, colors.dark + '22');
  const stroke = (opacity: number, width: number) => {
    ctx.globalAlpha = frame.trail * opacity;
    ctx.strokeStyle = shade;
    ctx.lineWidth = width + 2;
    ctx.stroke();
    ctx.strokeStyle = colors.rim;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.strokeStyle = colors.core;
    ctx.lineWidth = width * .38;
    ctx.stroke();
  };
  if (hit.style === 'sword') {
    for (let j = 0; j < 2; j++) {
      const h = (18 + 30 * f + 14 * j) * bend;
      const x = -distance * (1 - j * .23);
      ctx.beginPath();
      ctx.moveTo(x, start);
      ctx.quadraticCurveTo(x * .34, h * 1.6, 5, -h * .32);
      ctx.quadraticCurveTo(x * .32, h * 1.6 - (j ? 5 : 14), x, start);
      ctx.fillStyle = colors.rim;
      ctx.globalAlpha = frame.trail * (j ? .35 : .65);
      ctx.fill();
      stroke(j ? .48 : .88, j ? 1.3 : 2.7);
    }
  } else if (hit.style === 'palm') {
    const h = (74 + 63 * f) * bend;
    const w = Math.min(distance, h * .91);
    // 바람이 맞은 자리에서 위아래로 풀린다. 원화의 세 붓끝을 그대로 남긴다.
    const shadow = ink('duel-ink-palm', colors.dark);
    const light = ink('duel-ink-palm', colors.core);
    const glow = ink('duel-ink-palm', colors.rim);
    if (shadow && light && glow) {
      ctx.translate(-distance * .16, 0);
      ctx.rotate(f * .22);
      ctx.globalAlpha = frame.trail;
      ctx.drawImage(shadow, -w, -h * .5, w, h);
      ctx.drawImage(glow, -w, -h * .5, w * .97, h);
      ctx.drawImage(light, -w, -h * .48, w * .91, h * .96);
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let j = 0; j <= 22; j++) {
        const u = j / 22;
        const r = Math.sin(u * Math.PI) * (16 + f * 31) * bend;
        const curl = side * Math.sin(u * 6.8 - f * 4) + .26;
        ctx.lineTo(-distance * (1 - u), start * (1 - u) + r * curl);
      }
      stroke(side === 1 ? .92 : .66, side === 1 ? 4.5 : 2);
    }
    const spiral = ink('duel-ink-qi', colors.rim);
    if (spiral) {
      const r = (27 + 39 * f) * bend;
      ctx.translate(-distance * .26, 0);
      ctx.rotate(f * 3.2);
      ctx.globalAlpha = frame.trail * .68;
      ctx.drawImage(spiral, -r, -r, 2 * r, 2 * r);
    }
  }
  ctx.restore();
}

function drawGround(ctx: CanvasRenderingContext2D, frame: Frame, colors: Colors, ink: Ink, dust?: HTMLImageElement) {
  const { radius, spread, t } = frame;
  // 가로로 누운 충격파. 돌이 튀어 오른 자리를 지나며 가느다란 두 번째 물결이 갈라진다.
  if (frame.wave > 0) {
    const base = ink('stroke-ring', colors.dark);
    const crest = ink('stroke-ring', colors.core);
    const glow = ink('stroke-ring', colors.rim);
    if (base && crest && glow) {
      ctx.save();
      ctx.globalAlpha = frame.wave;
      ctx.scale(1, .155);
      ctx.rotate(-.7 + spread);
      const r = radius * 1.16;
      ctx.drawImage(base, -r, -r, 2 * r, 2 * r);
      ctx.drawImage(glow, -.96 * r, -.96 * r, 1.92 * r, 1.92 * r);
      ctx.drawImage(crest, -.89 * r, -.89 * r, 1.78 * r, 1.78 * r);
      ctx.rotate(Math.PI);
      ctx.globalAlpha = frame.wave * .64;
      ctx.drawImage(crest, -.66 * r, -.66 * r, 1.32 * r, 1.32 * r);
      ctx.restore();
    }
  }
  if (dust && frame.dust > 0) {
    for (const side of [-1, 1]) {
      const size = (54 + radius * .83) * (side < 0 ? .86 : 1);
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(6 + radius * .24, 3 - t * 13);
      ctx.globalAlpha = frame.dust;
      ctx.drawImage(dust, 0, -size * .49, size, size * 2 / 3);
      ctx.restore();
    }
  }
  for (let i = 0; i < frame.chips; i++) {
    const chip = chipAt(i, t);
    if (!chip.alpha) continue;
    const size = 1.7 + (i * 7 % 5) * .76;
    ctx.save();
    ctx.translate(chip.x, chip.y - size + (i % 3 - 1) * 3);
    ctx.rotate(chip.angle);
    ctx.globalAlpha = chip.alpha;
    ctx.fillStyle = colors.dark;
    ctx.beginPath();
    ctx.moveTo(-size * 1.5, 0);
    ctx.lineTo(-size * .4, -size);
    ctx.lineTo(size * 1.2, -size * .4);
    ctx.lineTo(size * .55, size);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i % 3 ? colors.rim : colors.sand;
    ctx.beginPath();
    ctx.moveTo(-size * 1.5, 0);
    ctx.lineTo(-size * .4, -size);
    ctx.lineTo(size * 1.2, -size * .4);
    ctx.lineTo(-size * .2, size * .16);
    ctx.fill();
    ctx.restore();
  }
  // 바닥에 남는 한 줄은 먼지가 아직 도착하지 않아도 보인다.
  ctx.globalAlpha = .5 * frame.dust;
  ctx.fillStyle = colors.sand;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14 + spread * 58, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAftershock(ctx: CanvasRenderingContext2D, hit: Strike, frame: Frame,
  width: number, ground: number, fit: number, immortal: boolean, ink: Ink, dust?: HTMLImageElement) {
  const colors = immortal ? jade : gold;
  ctx.save();
  ctx.translate(hit.to * width, ground);
  ctx.scale(fit, fit);
  if (hit.weight !== 'finisher') drawEcho(ctx, hit, (hit.to - hit.from) * width / fit, frame, colors, ink);
  drawGround(ctx, frame, colors, ink, dust);
  ctx.restore();
}
