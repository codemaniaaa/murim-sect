import { auraOf } from './palette';

const TAU = 2 * Math.PI;

// 삼류부터 진선까지. 손바닥이나 수인 끝의 위치를 다듬은 원화의 왼쪽 위에서 잰 비율이다.
const hands: readonly (readonly [number, number][])[] = [
  [[.55, .765]], [[.2, .715], [.89, .715]], [[.58, .385]], [[.545, .39]],
  [[.54, .59]], [[.085, .57], [.91, .57]], [[.54, .38]], [[.51, .39]],
  [[.55, .72]], [[.53, .58]], [[.52, .37]], [[.1, .395], [.9, .395]],
  [[.525, .39]], [[.54, .59]], [[.53, .42]], [[.125, .4], [.885, .4]],
  [[.13, .385], [.89, .385]],
];

export const meditationArt = hands.map((points, realm) => ({
  file: `meditation-${realm}.webp`,
  height: 100 + realm * 2,
  points,
}));

/** 무대에서만 세는 호흡 횟수. 가속을 켜고 끌 때 현재 숨의 위치를 잇는다. */
export function nextBreath(cycles: number, dt: number, boost: boolean, calm: boolean): number {
  return calm ? 0 : cycles + dt / (boost ? 2.5 : 5);
}

export function meditationFrame(realm: number, cycles: number, boost: boolean, calm: boolean) {
  const phase = calm ? 0 : cycles % 1;
  const inhale = calm ? .5 : .5 - .5 * Math.cos(TAU * phase);
  const exhale = Math.max(0, phase * 2 - 1);
  return {
    realm, boost, calm, phase, inhale, exhale,
    turn: calm ? 0 : cycles * Math.PI / 3,
    lift: realm < 6 ? 0 : 14 + 8 * inhale,
    haloRadius: 65 + realm * 2.5 + inhale * 4,
    haloHeight: meditationArt[realm].height * .77,
    radius: 65 + realm * 3.5,
    petals: realm < 2 ? 0 : 4 + 2 * Math.floor(realm / 2),
    color: auraOf(realm),
  };
}

type Breath = ReturnType<typeof meditationFrame>;

/** 먼저 바닥의 빛과 연판을 깔고, 내쉬는 숨을 따라 물결과 잎이 가장자리로 번진다. */
export function drawBreathField(ctx: CanvasRenderingContext2D, frame: Breath,
  x: number, ground: number, fit: number, leaf?: HTMLImageElement) {
  const { realm, radius, boost, inhale, exhale, petals, color, turn } = frame;
  const gold = realm >= 5 ? '#fff0b4' : '#fff6df';
  const power = .43 + .24 * inhale + (boost ? .23 : 0);
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(fit, fit);
  ctx.save();
  ctx.scale(1, .21);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, gold);
  glow.addColorStop(.69, `rgba(${color},.74)`);
  glow.addColorStop(1, `rgba(${color},0)`);
  ctx.globalAlpha = power * .76;
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  if (petals) {
    ctx.rotate(turn * .32);
    ctx.beginPath();
    const width = radius * 1.5 / petals;
    for (let i = 0; i < petals; i++) {
      ctx.rotate(TAU / petals);
      ctx.moveTo(radius * .24, 0);
      ctx.bezierCurveTo(radius * .55, -width, radius * .67, -width, radius * .91, 0);
      ctx.bezierCurveTo(radius * .67, width, radius * .55, width, radius * .24, 0);
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = gold;
    ctx.globalAlpha = power;
    ctx.stroke();
    ctx.globalAlpha = power * .28;
    ctx.fillStyle = gold;
    ctx.fill();
  }
  ctx.restore();

  const ring = (r: number, alpha: number, stroke: string, weight: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * .21, 0, 0, TAU);
    ctx.stroke();
  };
  const tone = `rgb(${color})`;
  ring(radius, power * .7, tone, 2);
  ring(radius - 1, power, gold, 1);
  if (realm >= 6) ring(radius * .92, power * .8, gold, 1);
  if (exhale > 0) {
    const reach = radius * (.52 + .77 * (1 - (1 - exhale) ** 2));
    const alpha = Math.sin(Math.PI * exhale) * (boost ? .95 : .68);
    ring(reach, alpha * .54, tone, 3);
    ring(reach, alpha, gold, 1.35);
  }

  // 하계의 잎과 꽃이 양쪽에서 떠오른다. 등선하면 같은 자리에 금빛 별이 맺힌다.
  if (!frame.calm) {
    const count = 2 + Math.floor(realm / 2);
    for (let i = 0; i < count; i++) {
      const p = (frame.phase + i * .618) % 1;
      const side = i % 2 ? -1 : 1;
      const width = radius * (.85 + .28 * Math.sin(p * Math.PI) - .2 * inhale);
      const rise = (48 + realm * 5 + (boost ? 25 : 0)) * p;
      ctx.save();
      ctx.translate(side * (width + 10 * Math.cos(i * 7 + p * TAU)), -rise);
      ctx.globalAlpha = Math.sin(Math.PI * p) * .92;
      if (leaf && realm < 8) {
        ctx.rotate(side * (p * 4 + i));
        const h = 12 * leaf.naturalHeight / leaf.naturalWidth;
        ctx.drawImage(leaf, -6, -h / 2, 12, h);
      } else {
        const r = 3 + 2 * inhale;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.55);
        ctx.quadraticCurveTo(.7, 0, r, 0);
        ctx.quadraticCurveTo(.7, 0, 0, r * 1.55);
        ctx.quadraticCurveTo(-.7, 0, -r, 0);
        ctx.quadraticCurveTo(-.7, 0, 0, -r * 1.55);
        ctx.strokeStyle = tone;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = gold;
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

/** 손끝의 작은 빛은 인물 앞에 그린다. 원화의 비율을 그대로 써서 양손을 벌려도 자리가 맞는다. */
export function drawPalmLight(ctx: CanvasRenderingContext2D, frame: Breath,
  x: number, base: number, height: number, width: number) {
  const { boost, inhale, realm, color } = frame;
  const reach = height * (.072 + .051 * inhale + (boost ? .033 : 0));
  ctx.save();
  ctx.globalAlpha = .57 + .31 * inhale + (boost ? .12 : 0);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
  light.addColorStop(0, '#fff');
  light.addColorStop(.16, '#fff3ad');
  light.addColorStop(.47, `rgba(${color},.8)`);
  light.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = light;
  for (const [u, v] of meditationArt[realm].points) {
    ctx.save();
    ctx.translate(x + (u - .5) * width, base - (1 - v) * height);
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.restore();
  }
  ctx.restore();
}
