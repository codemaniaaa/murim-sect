import * as B from '../core/balance';
import * as G from '../core/game';
import { sceneImage } from './scene-image';
import sprites from './sprites.json';

const art = sprites.grotto;
export const DISCOVERY_MS = 5200;
export const treasuryFile = 'grotto-land-10.webp';
export const floorNames = [
  '청옥 월문', '연화 석굴', '향운전', '지하 대장간', '용골 협곡', '금사각', '바람 종루', '천년 영지림', '지하 영천',
];

export function floorArt(depth: number) {
  return {
    name: floorNames[depth],
    file: `grotto-land-${depth + 1}.webp`,
    fallback: depth === B.RELICS.length ? 'cave-spring.webp'
      : depth < 3 ? 'cave-gate.webp' : depth < 6 ? 'cave-hall.webp' : 'cave-root.webp',
  };
}

export function treasureFile(depth: number): string {
  return art.treasures[depth].file;
}

export function oldTreasure(depth: number): string {
  return depth === B.RELICS.length ? 'item-spring' : `item-relic-${depth}`;
}

export function collected(s: G.GameState, depth: number): boolean {
  if (depth === B.RELICS.length) return s.springs > 0;
  return depth >= 0 && depth < s.relics;
}

export interface Discovery {
  depth: number;
  at: number;
  replay: boolean;
}

/** 보상은 코어가 지급한다. 시계가 끝나도 실제 획득 사건이 오기 전에는 상자를 열지 않는다. */
export function grottoView(s: G.GameState, discovery: Discovery | null, now: number, calm: boolean) {
  const showing = discovery && collected(s, discovery.depth) && (discovery.replay || now - discovery.at < DISCOVERY_MS);
  const depth = showing ? discovery.depth : s.relics;
  const replay = !!(showing && discovery.replay);
  const age = showing ? (calm ? DISCOVERY_MS : Math.max(0, now - discovery.at)) : 0;
  const progress = s.exploring ? Math.max(0, Math.min(1, 1 - s.exploreLeft / G.exploreSeconds(s))) : 0;
  const phase = replay ? 'replay' : showing ? 'found' : s.exploring ? 'walking' : 'ready';
  const frame = age < 240 ? 0 : age < 495 ? 1 : 2;
  const lift = Math.min(1, Math.max(0, (age - 495) / 820));
  const percent = Math.floor(progress * 100);
  return {
    depth, age, phase, frame, percent, lift: 1 - (1 - lift) ** 3, spring: depth === B.RELICS.length,
    location: showing ? 1 : calm ? percent / 100 : progress,
    floor: floorArt(depth),
  };
}

type View = ReturnType<typeof grottoView>;
type Context = CanvasRenderingContext2D;

function halo(ctx: Context, x: number, y: number, r: number, color: string): void {
  const wash = ctx.createRadialGradient(x, y, 0, x, y, r);
  wash.addColorStop(0, color);
  wash.addColorStop(1, 'transparent');
  ctx.fillStyle = wash;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function shadow(ctx: Context, x: number, y: number, width: number): void {
  ctx.fillStyle = '#160e0a80';
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.46, width * 0.07, 0, 0, 2 * Math.PI);
  ctx.fill();
}

function explorer(ctx: Context, key: 'scout' | 'porter' | 'walk', x: number, y: number, h: number, ms: number): boolean {
  const frames = key === 'walk' ? sprites.yard.walk : art[key];
  const index = Math.floor(ms / 170) % frames.length;
  const image = sceneImage(frames[index].file) ?? sceneImage(frames[0].file);
  if (!image) return false;
  const width = h * image.naturalWidth / image.naturalHeight;
  shadow(ctx, x, y, h * 0.72);
  const left = x - width * 0.5;
  ctx.drawImage(image, left, y - h, width, h);
  if (key !== 'scout') return true;
  const lampX = left + width * 0.87;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, lampX, y - h * 0.47, h * (0.4 + 0.04 * Math.sin(ms / 170)), '#ff9e32bb');
  ctx.restore();
  return true;
}

function radiance(ctx: Context, x: number, y: number, r: number, view: View, calm: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, 0, 0, r, view.spring ? '#47edffbd' : '#ffb039b8');
  if (!calm) {
    ctx.rotate(view.age * 0.00018);
    for (let i = 0; i < 22; i++) {
      ctx.rotate(Math.PI / 11);
      const reach = r * (0.7 + (i % 5) / 5);
      ctx.fillStyle = view.spring ? '#7ffff523' : '#ffcd6221';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(reach, -r * 0.06);
      ctx.lineTo(reach * 1.12, r * 0.06);
      ctx.closePath();
      ctx.fill();
      const d = ((i * 0.618 + view.age / 1700) % 1) * reach;
      ctx.fillStyle = '#ffecab';
      ctx.fillRect(d, 0, r * 0.018, r * 0.03);
    }
  }
  ctx.restore();
}

function reward(ctx: Context, view: View, x: number, base: number, size: number, calm: boolean): boolean {
  const replay = view.phase === 'replay';
  const opening = view.phase === 'found' || replay;
  let ready = true;
  if (view.spring) {
    const water = base - size * 0.06;
    halo(ctx, x, water, size * 0.26, '#48efffbb');
    for (let i = 1; i <= 3; i++) {
      const radius = (0.04 + i * 0.04) * size;
      ctx.beginPath();
      ctx.ellipse(x, water, radius, radius * 0.15, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#adefffdb';
      ctx.stroke();
    }
  } else {
    const coffer = sceneImage(art.coffer[view.frame].file);
    ready = !!coffer;
    const chest = coffer ?? sceneImage(art.coffer[0].file);
    const width = size * (replay ? 0.37 : 0.274);
    halo(ctx, x, base - size * 0.08, size * 0.25, '#ffd87299');
    if (chest) {
      const h = width * chest.naturalHeight / chest.naturalWidth;
      shadow(ctx, x, base, width);
      ctx.drawImage(chest, x - width / 2, base - h, width, h);
    }
  }
  if (!opening) return ready;
  const image = sceneImage(treasureFile(view.depth), `reward-${oldTreasure(view.depth)}.webp`);
  if (!view.lift) return false;
  const hover = calm ? 0 : Math.sin(view.age / 360) * size * 0.018;
  const y = base - size * (0.12 + view.lift * (replay ? 0.52 : 0.45)) + hover;
  radiance(ctx, x, y, size * 0.43 * view.lift, view, calm);
  if (!image) return false;
  const fit = size * view.lift * (replay ? 0.424 : 0.35) / Math.max(image.naturalWidth, image.naturalHeight);
  const w = image.naturalWidth * fit;
  const h = image.naturalHeight * fit;
  ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  return ready;
}

// 연출 줄이기에서는 모든 그림을 받은 뒤 위치나 창 크기가 바뀔 때만 다시 그린다.
const stills = new WeakMap<HTMLCanvasElement, string>();

/** 실시간 탐험, 발견, 비고에서의 다시 보기가 한 무대를 공유한다. */
export function drawGrotto(canvas: HTMLCanvasElement, land: HTMLImageElement, view: View, now: number, calm: boolean): void {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const ratio = Math.min(2, window.devicePixelRatio, 1800 / w);
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
  const key = calm ? [canvas.width, canvas.height, w, h, view.phase, view.depth, view.location, land.src].join('|') : '';
  if (calm && stills.get(canvas) === key) return;
  stills.delete(canvas);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const replay = view.phase === 'replay';
  if (land.complete && land.naturalWidth) {
    const scale = Math.max(w / land.naturalWidth, h / land.naturalHeight);
    const width = land.naturalWidth * scale;
    const height = land.naturalHeight * scale;
    ctx.drawImage(land, (w - width) * (replay ? 0.5 : 0.63), h - height, width, height);
  }
  const size = Math.min(w / 2.45, h);
  const base = h - size * 0.054;
  let partyReady = true;
  if (!replay) {
    const x = w * (0.28 + 0.36 * view.location);
    const step = !calm && view.phase === 'walking' ? now : 0;
    const pupil = explorer(ctx, 'walk', x - size * 0.35, base - size * 0.035, size * 0.255, step && step + 202);
    const porter = explorer(ctx, 'porter', x - size * 0.19, base, size * 0.32, step && step + 345);
    const scout = explorer(ctx, 'scout', x, base, size * 0.354, step);
    partyReady = pupil && porter && scout;
  }
  const displayX = w < 580 ? 0.69 : 0.5;
  const rewardReady = reward(ctx, view, w * (replay ? displayX : 0.834), base, size, calm);
  if (calm) {
    if (land.complete && land.naturalWidth && partyReady && rewardReady) stills.set(canvas, key);
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = view.spring ? '#a2ffff' : '#ffe388';
  for (let i = 0; i < 32; i++) {
    const phase = i * 0.735 + now / (6700 + i * 173);
    ctx.globalAlpha = 0.56 + 0.42 * Math.sin(phase * 23);
    const x = w * (0.05 + 0.9 * (i * 0.618 % 1)) + size * Math.sin(phase * 4) * 0.06;
    const y = base - (phase % 1) * h;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.8, size * 0.005) * (1 + i % 3 * 0.24), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
