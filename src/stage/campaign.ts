import * as B from '../core/balance';
import type { GameState } from '../core/game';
import { sceneImage } from './scene-image';
import sprites from './sprites.json';

export const VICTORY_MS = 4200;
export type CampaignEvent = { rival: number; at: number };

export function campaignLand(index: number): string {
  return `campaign-land-${index + 1}.webp`;
}

/** 조회는 전장 그림만 바꾼다. 복속 연출은 실제 공략이 끝난 곳에서만 잠시 남긴다. */
export function campaignView(s: GameState, inspected: number | null, victory: CampaignEvent | null, now: number) {
  const cleared = s.rivals === B.RIVALS.length;
  const age = victory && victory.rival === s.rivals - 1 ? now - victory.at : Infinity;
  const celebrating = inspected === null && age >= 0 && age < VICTORY_MS;
  const index = inspected ?? (celebrating || cleared ? s.rivals - 1 : s.rivals);
  const status = celebrating ? 'victory' : index < s.rivals ? 'done' : index > s.rivals ? 'locked' : s.warring ? 'siege' : 'ready';
  const progress = index < s.rivals ? 1 : status === 'siege'
    ? Math.max(0, Math.min(1, s.warProgress / B.RIVALS[index].strength)) : 0;
  return { index, status, progress, age, cleared };
}

type View = ReturnType<typeof campaignView>;
type Context = CanvasRenderingContext2D;
const { leader, rival, flags } = sprites.campaign;
const pollen = ['#f5d18a', '#b1ec91', '#ffdb86', '#f86022', '#cfff85', '#c6e9ff', '#ffac43', '#f7d3ff', '#ff8559', '#ffc15e'];

/** 기수의 도착 지점은 공략 진행률을 따른다. */
export function battleLine(progress: number, marchAge: number, calm: boolean): number {
  const arrived = calm ? 1 : Math.min(1, Math.max(0, marchAge / 1950));
  return 0.31 + (0.13 + 0.28 * progress) * (1 - (1 - arrived) ** 2);
}

function ground(ctx: Context, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.17, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(37,18,12,.38)';
  ctx.fill();
}

export function drawMarcher(ctx: Context, kind: 'leader' | 'rival' | 'pupil', x: number, y: number, height: number, t: number,
  left = kind === 'rival'): boolean {
  const frames = kind === 'leader' ? leader : kind === 'rival' ? rival : sprites.yard.walk;
  const pose = Math.floor(t / 165) % frames.length;
  const image = sceneImage(frames[pose].file) ?? sceneImage(frames[0].file);
  if (!image) return false;
  const w = height * image.naturalWidth / image.naturalHeight;
  ctx.save();
  ctx.translate(x, y);
  if (left) ctx.scale(-1, 1);
  ground(ctx, 0, 0, height * (kind === 'leader' ? 0.24 : 0.32));
  ctx.drawImage(image, -w * (kind === 'leader' ? 0.58 : 0.5), -height, w, height);
  ctx.restore();
  return true;
}

function standard(ctx: Context, index: number, x: number, y: number, size: number, drop: number): void {
  const flag = sceneImage(flags[index].file);
  const image = flag ?? sceneImage(sprites.banners[index].file);
  if (!image || drop === 1) return;
  const width = size * image.naturalWidth / image.naturalHeight;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 1 - drop;
  ctx.rotate(drop * 1.31);
  // 바깥 기둥에서 천이 안쪽으로 펄럭인다.
  ctx.scale(-1, 1);
  ctx.drawImage(image, -width * (flag ? flags[index] : sprites.banners[index]).anchorX, -size, width, size);
  ctx.restore();
}

function sparks(ctx: Context, x: number, y: number, size: number, t: number, victory: boolean): void {
  const f = victory ? t / 1950 : t % 1700 / 1700;
  if (f >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  glow.addColorStop(0, '#fff9cb');
  glow.addColorStop(0.34, '#ffa43997');
  glow.addColorStop(1, '#e0580800');
  ctx.globalAlpha = Math.max(0, 1 - f * 3);
  ctx.fillStyle = glow;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.globalAlpha = 1 - f;
  ctx.fillStyle = '#ffda6c';
  for (let i = 0; i < (victory ? 76 : 15); i++) {
    const angle = i * 2.4;
    const reach = size * (0.08 + f * (1 + i % 5 * 0.52));
    const u = Math.cos(angle) * reach;
    const v = -Math.abs(Math.sin(angle)) * reach + size * f * f;
    ctx.fillRect(u, v, size * 0.035, size * 0.07);
  }
  ctx.restore();
}

export function drawCampaign(canvas: HTMLCanvasElement, view: View, now: number, marchAge: number, calm: boolean): void {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const dpr = Math.min(2, devicePixelRatio, 1800 / w);
  if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
  if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { index, status } = view;
  // 연출을 줄이면 정수 진행률이 바뀔 때만 대열 위치를 갱신한다.
  const progress = calm ? Math.floor(view.progress * 100) / 100 : view.progress;
  const art = sceneImage(campaignLand(index));
  if (art) {
    const zoom = Math.max(w / art.naturalWidth, h / art.naturalHeight);
    const width = art.naturalWidth * zoom;
    const height = art.naturalHeight * zoom;
    ctx.drawImage(art, (w - width) * 0.66, h - height, width, height);
  }
  const t = calm ? 0 : now;
  const won = status === 'victory' || status === 'done';
  const active = status === 'siege';
  const size = Math.min(h, w / 2.32);
  const line = (won ? 0.78 : active ? battleLine(progress, marchAge, calm) : 0.3) * w;
  const y = h - size * 0.064;
  const fall = won ? (calm ? 1 : Math.min(1, view.age / 850)) : 0;
  if (fall < 1) standard(ctx, index, w * 0.958, y - size * 0.058, size * 0.52, fall);
  if (status !== 'locked') {
    // 두 줄의 제자들이 기수 뒤를 따르고, 앞줄까지의 거리는 공략이 진행될수록 길어진다.
    const moving = active && !calm;
    const count = active ? 8 : 5;
    const span = line - size * 0.26;
    for (let i = 0; i < count; i++) {
      const back = i < count / 2;
      const k = (i * 0.618 + (moving ? now / 5600 : 0)) % 1;
      const x = size * 0.08 + k * span;
      ctx.globalAlpha = moving ? Math.min(1, k * 12, (1 - k) * 12) : 1;
      drawMarcher(ctx, 'pupil', x, y - size * (back ? 0.114 : 0.04), size * (back ? 0.19 : 0.245), moving ? t + i * 101 : 0);
    }
    ctx.globalAlpha = 1;
    drawMarcher(ctx, 'leader', line - size * 0.14, y, size * 0.455, moving ? t : 0);
  }
  if (!won) {
    const count = active ? Math.ceil(6 * (1 - progress)) : 3;
    const lead = active ? line + size * 0.16 : w * 0.73;
    for (let i = count - 1; i >= 0; i--) {
      const x = lead + (w * 0.92 - lead) * i / Math.max(1, count - 1);
      drawMarcher(ctx, 'rival', x, y - size * (i % 2 * 0.068 + i * 0.009), size * (0.288 - i % 2 * 0.063),
        active && !calm ? t + i * 132 : 0);
    }
  }
  if (calm) return;
  if (active && marchAge > 1200) sparks(ctx, line, y - size * 0.16, size * 0.107, t, false);
  if (status === 'victory') sparks(ctx, w * 0.74, y - size * 0.2, size * 0.41, view.age, true);
  ctx.fillStyle = won ? '#ffdf72' : pollen[index];
  for (let i = 1; i <= (won ? 66 : 26); i++) {
    const phase = i * 0.713 + t / (6000 + i * 96);
    const x = ((1 + i * 0.413 + Math.sin(phase * 3) * 0.08) % 1) * w;
    const r = size * (0.004 + i % 3 * 0.0025);
    ctx.globalAlpha = 0.52 + 0.36 * Math.cos(phase * 11);
    ctx.beginPath();
    ctx.ellipse(x, (phase % 1) * h, r * 1.4, r * 0.7, phase * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
