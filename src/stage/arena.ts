import * as G from '../core/game';
import type sprites from './sprites.json';

export type RivalId = keyof typeof sprites.rivalActions;

export interface Arena {
  id: RivalId;
  name: string;
  color: string;
  weather: 'maple' | 'rain' | 'gold' | 'fire' | 'snow' | 'stars';
  focus: number;
}

const arenas: Record<string, Arena> = {
  도왕: { id: 'king', name: '단풍 고개', color: '#c94217', weather: 'maple', focus: 0.21 },
  창성: { id: 'star', name: '비취 폭포', color: '#187d71', weather: 'rain', focus: 0.50 },
  권황: { id: 'emperor', name: '금종대', color: '#a75713', weather: 'gold', focus: 0.44 },
  마존: { id: 'lord', name: '홍월루', color: '#f35433', weather: 'fire', focus: 0.39 },
  검신: { id: 'sage', name: '설운봉', color: '#44759a', weather: 'snow', focus: 0.51 },
  '태고 야차': { id: 'yaksha', name: '천식대', color: '#9852be', weather: 'stars', focus: 0.39 },
};

/** 대회와 재대결, 선방에서 이름이 겹치는 다른 상대는 전용 초상과 결전지를 쓰지 않는다. */
export function arenaFor(foe: number, repeat = false, tour = false): Arena | undefined {
  if (repeat || tour || !G.STORY_FOES.includes(foe)) return;
  return arenas[G.foeTitle(foe)];
}

export function arenaFile(arena: Arena) {
  return `arena-${arena.id}.webp`;
}

export function showdownFile(arena: Arena) {
  return `showdown-${arena.id}.webp`;
}

/** 발밑 문양과 체력 띠, 비무첩에 쓰는 같은 경계. 절초로 이미 끝난 판에는 띄우지 않는다. */
export const LAST_STAND = .3;
export function lastStand(hp: number, max: number) {
  return hp > 0 && hp <= max * LAST_STAND;
}

// 전신 그림마다 머리 장식과 소품이 차지하는 높이가 다르다. 대기 자세의 얼굴 크기를 기준으로 맞춘다.
export const rivalSizes: Record<RivalId, { attack: number; bow: number }> = {
  king: { attack: 151, bow: 117 },
  star: { attack: 158, bow: 114 },
  emperor: { attack: 147, bow: 105 },
  lord: { attack: 156, bow: 106 },
  sage: { attack: 151, bow: 110 },
  yaksha: { attack: 162, bow: 127 },
};

/** 발판과 수평선의 높이는 고정한다. 좁은 화면에서만 명소를 중심으로 양옆을 덜어 낸다. */
export function arenaCrop(width: number, height: number, sourceWidth: number, sourceHeight: number, focus: number) {
  const sw = Math.min(sourceWidth, sourceHeight * width / height);
  return { sx: (sourceWidth - sw) * focus, sw };
}

export function drawArena(ctx: CanvasRenderingContext2D, plate: HTMLImageElement, arena: Arena,
  width: number, height: number, ground: number, foeX: number, fit: number,
  opacity: number, time: number, age: number, finalStand: boolean, calm: boolean) {
  const { sx, sw } = arenaCrop(width, height, plate.naturalWidth, plate.naturalHeight, arena.focus);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(plate, sx, 0, sw, plate.naturalHeight, 0, 0, width, height);
  if (!calm) {
    if (finalStand) drawLastStand(ctx, arena.color, width, height, ground, foeX, fit, time, opacity);
    drawWeather(ctx, arena, width, height, time, opacity);
    // 대면 순간에 발밑으로 퍼지는 두 겹의 문양. 마지막 삼 할에서는 한 번씩 맥동한다.
    const p = age < 1 ? age : finalStand ? (age - 1) % 1.65 / 1.65 : 1;
    if (p < 1) {
      ctx.translate(foeX, ground);
      const r = (32 + 87 * (1 - (1 - p) ** 3)) * fit;
      ctx.scale(1, 0.21);
      ctx.globalAlpha = opacity * (1 - p) * 0.87;
      ctx.strokeStyle = arena.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#fff3be';
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 5, 3, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** 결전지의 빛이 가장자리에서 짙어지고 두 줄기 기운이 맞수의 등 뒤를 휘감는다. */
function drawLastStand(ctx: CanvasRenderingContext2D, color: string, w: number, h: number, ground: number,
  x: number, fit: number, t: number, opacity: number) {
  ctx.save();
  const pulse = (1 + Math.cos(t * 3.8)) / 2;
  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, '#120f24b0');
  shade.addColorStop(.36, '#130e2000');
  shade.addColorStop(.74, color + '12');
  shade.addColorStop(1, color + 'b8');
  ctx.fillStyle = shade;
  ctx.globalAlpha = opacity * (.82 + .16 * pulse);
  ctx.fillRect(0, 0, w, h);
  ctx.translate(x, ground - 83 * fit);
  ctx.scale(fit, fit);
  const aura = ctx.createRadialGradient(0, 0, 21, 0, 0, 120);
  aura.addColorStop(0, '#fff3c7');
  aura.addColorStop(.66, color + '79');
  aura.addColorStop(1, color + '00');
  ctx.fillStyle = aura;
  ctx.fillRect(-120, -120, 240, 240);
  ctx.rotate(t * .95);
  for (let i = 0; i < 2; i++) {
    const r = 90 + 6 * pulse;
    for (const bright of [false, true]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI / 2);
      // 안쪽 곡선을 더 깊이 당겨 끝이 가늘어지는 초승달을 만든다.
      const bend = r * (bright ? .514 : .42);
      ctx.bezierCurveTo(bend, r, r, bend, r, 0);
      ctx.fillStyle = bright ? '#ffefab' : color;
      ctx.fill();
    }
    ctx.rotate(Math.PI);
  }
  ctx.restore();
}

function drawWeather(ctx: CanvasRenderingContext2D, arena: Arena, w: number, h: number, t: number, opacity: number) {
  const { weather } = arena;
  const up = weather === 'fire' || weather === 'gold' || weather === 'stars';
  const rain = weather === 'rain';
  const count = Math.min(42, Math.ceil(w / (rain ? 22 : 42)));
  const speed = rain ? 235 : up ? 23 : 36;
  ctx.fillStyle = weather === 'snow' ? '#fff' : up ? '#ffdf94' : arena.color;
  ctx.strokeStyle = '#e0fffa';
  for (let i = 0; i < count; i++) {
    // 각 알갱이는 매 프레임 새로 뽑지 않고 고유한 경로를 돈다.
    const phase = (i * 0.75488 + t * speed * (1 + i % 4 / 6) / h) % 1;
    const x = (0.5 + i * 0.381966) % 1 * w + Math.sin(i + t * 1.6) * 12 + (rain ? (0.5 - phase) * 85 : 0);
    const y = (up ? 1 - phase : phase) * h;
    const r = 0.9 + i % 3 * 0.6;
    ctx.globalAlpha = opacity * Math.sin(phase * Math.PI) * (rain ? 0.48 : 0.86);
    ctx.beginPath();
    if (rain) {
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y + 11);
      ctx.stroke();
    } else if (weather === 'maple') {
      ctx.ellipse(x, y, r * 2.8, r, t * 2 + i, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather === 'stars') {
      ctx.ellipse(x, y, r * 2.3, 0.8, 0, 0, Math.PI * 2);
      ctx.ellipse(x, y, 0.8, r * 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
