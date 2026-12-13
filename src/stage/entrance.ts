import type { FoeKind } from '../core/balance';
import * as G from '../core/game';
import { masterFor } from './challengers';
import { bandScale } from './form-cutin';

// 강호는 흙먼지, 대숲, 불깃. 선방은 연꽃 구름, 자색 번개, 금빛 파도다.
const winds = [
  ['dust', '#94512c'], ['bamboo', '#155f62'], ['feather', '#ae3922'],
  ['lotus', '#208679'], ['thunder', '#6845ae'], ['tide', '#195795'],
].map(([id, tint]) => ({ file: `foe-wind-${id}.webp`, tint }));

export function windFor(foe: number) {
  if (G.STORY_FOES.includes(foe) || masterFor(foe)) return;
  return winds[G.foeTier(foe) + (G.immortalFoe(foe) ? 3 : 0)];
}

export function entranceFile(foe: number) {
  return masterFor(foe)?.portrait ?? windFor(foe)?.file;
}

const steps: Record<FoeKind, { slide: number; drop: number; spread: number }> = {
  tough: { slide: 18, drop: 4, spread: 84 },
  fast: { slide: 62, drop: 0, spread: 124 },
  heavy: { slide: 8, drop: 32, spread: 98 },
};

/** 첫 타격이 닿기 전에 착지한다. 넓이와 높이는 무대 좌표이고 승패 판정에는 쓰지 않는다. */
export function windFrame(duel: Pick<G.DuelState, 'foe' | 'tour' | 'repeat'>, age: number, calm: boolean) {
  if (calm || duel.tour || duel.repeat || age < 0) return;
  const wind = windFor(duel.foe);
  if (!wind) return;
  const tier = G.foeTier(duel.foe);
  const kind = G.foeKind(duel.foe);
  const p = age / (.58 + tier * .1 + (G.immortalFoe(duel.foe) ? .1 : 0));
  if (p >= 1) return;
  const { slide, drop, spread } = steps[kind];
  const step = Math.min(1, age / .16);
  return {
    ...wind, kind, spread, tier, p,
    slide: slide * (1 - step) ** 2,
    lift: drop * (1 - step ** 2),
    alpha: Math.min(1, age / .12, (1 - p) * 1.6),
    size: (146 + tier * 18 + (G.immortalFoe(duel.foe) ? 20 : 0)) * (.8 + .2 * (1 - (1 - p) ** 3)),
  };
}

type WindFrame = NonNullable<ReturnType<typeof windFrame>>;

/** 발을 디딘 곳에 잔상이 남고 몸은 곧바로 첫 동작을 따라간다. 그림이 늦으면 바람과 발치의 파편만 남긴다. */
export function drawWind(ctx: CanvasRenderingContext2D, f: WindFrame, x: number, ground: number,
  fit: number, art: HTMLImageElement | null) {
  const { p, size, alpha, kind, spread } = f;
  const reach = 1 - (1 - p) ** 3;
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(fit, fit);
  if (art) {
    const w = size * art.naturalWidth / art.naturalHeight;
    ctx.save();
    ctx.globalAlpha = alpha * .88;
    ctx.translate(8 + 15 * p, -size * .47 - p * 15);
    ctx.rotate((.3 - p) * (kind === 'fast' ? .52 : .28));
    ctx.drawImage(art, -w / 2, -size / 2, w, size);
    ctx.restore();
  }
  if (kind === 'fast') {
    // 신법이 빠른 상대의 옷깃 뒤로 세 줄의 바람이 남는다.
    for (let i = 0; i < 3; i++) {
      const y = -45 - i * 32 + p * 14;
      ctx.globalAlpha = alpha * .65;
      ctx.beginPath();
      ctx.moveTo(-32, y);
      ctx.quadraticCurveTo(64, y + 9, spread + 37 * p, y - 19);
      ctx.quadraticCurveTo(64, y + 3, -32, y);
      ctx.fillStyle = i === 1 ? '#fff0c1' : f.tint;
      ctx.fill();
    }
  } else {
    const r = spread * reach;
    ctx.globalAlpha = alpha * .8;
    ctx.beginPath();
    ctx.ellipse(0, 1, r, r * .15, 0, 0, Math.PI * 2);
    ctx.lineWidth = kind === 'heavy' ? 3 : 1.6;
    ctx.strokeStyle = f.tint;
    ctx.stroke();
    ctx.lineWidth = .9;
    ctx.strokeStyle = '#ffedb1';
    ctx.stroke();
  }
  for (let i = 0; i < 10 + 3 * f.tier; i++) {
    const speed = .45 + (i * 7 % 13) / 15;
    const dist = spread * speed * reach;
    const rise = (kind === 'heavy' ? 75 : 42) * (1.42 - speed) * 4 * p * (1 - p);
    ctx.globalAlpha = alpha * .85;
    ctx.fillStyle = i % 3 ? f.tint : '#fff2c6';
    ctx.beginPath();
    ctx.ellipse(i % 2 ? dist : -dist, -rise + i % 4, 2 + i % 4, 1.3, i * 1.9 + 4 * p, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 위쪽 대결 띠와 두 사람의 머리 사이에 별호와 시선을 한 번만 펼친다. */
export function masterLayout(width: number, fit: number, age: number) {
  const span = Math.min(490, width * .91);
  // 가장 키가 큰 선방 고수도 뿔 끝이 드러나도록 전신의 높이와 대결 띠를 먼저 뺀다.
  const height = Math.min(62, span * .23, 282 - 196 * fit - 67 * bandScale(width, 1));
  const alpha = Math.max(0, Math.min(1, age / .12, (1.05 - age) / .24));
  const reveal = 1 - (1 - Math.min(1, age / .18)) ** 3;
  return { span, height, left: (width - span) / 2, top: 67 * bandScale(width, alpha), alpha, reveal };
}

export function drawMasterPortrait(ctx: CanvasRenderingContext2D, layout: ReturnType<typeof masterLayout>,
  master: NonNullable<ReturnType<typeof masterFor>>, portrait: HTMLImageElement, brush: string, print: string) {
  const { span, height, left, top, alpha, reveal } = layout;
  const tilt = height * .36;
  ctx.save();
  ctx.translate(left, top);
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(tilt, 0);
  ctx.lineTo(span, 0);
  ctx.lineTo(span - tilt, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  ctx.rect(span * (1 - reveal), 0, span, height);
  ctx.clip();
  ctx.fillStyle = '#101827';
  ctx.fillRect(0, 0, span, height);

  // 비무첩에서는 오른쪽을 향한다. 무대에서는 상대가 주인공을 바라보도록 뒤집는다.
  const w = span * .74;
  const h = w * portrait.naturalHeight / portrait.naturalWidth;
  ctx.save();
  ctx.translate(span * 1.1 + 12 * (1 - reveal), 0);
  ctx.scale(-1, 1);
  ctx.drawImage(portrait, 0, height / 2 - h * master.eye, w, h);
  ctx.restore();

  const shade = ctx.createLinearGradient(0, 0, span, 0);
  shade.addColorStop(0, master.color);
  shade.addColorStop(.18, '#151927');
  shade.addColorStop(.42, '#151927');
  shade.addColorStop(.57, '#15192700');
  shade.addColorStop(.91, '#15192700');
  shade.addColorStop(1, master.color);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, span, height);
  ctx.fillStyle = '#f8d995';
  ctx.fillRect(0, 0, span, 1.6);
  ctx.fillRect(0, height - 1.6, span, 1.6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(11, height * .2)}px ${print}`;
  ctx.fillText(master.realm + ' 대성', span * .24, height * .24, span * .32);
  ctx.font = `400 ${height * .61}px ${brush}`;
  ctx.fillStyle = '#fff6d9';
  ctx.fillText(master.name, span * .24, height * .65, span * .32);
  ctx.restore();
}
