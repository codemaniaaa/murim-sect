import * as B from '../core/balance';
import * as G from '../core/game';
import sprites from './sprites.json';
import { sceneImage } from './scene-image';
import { skyWeights, yardBackdrop, yardLighting, type HallLight } from './yard-light';
import type { YardBlend } from './yard-sky';

const halls = { trainingGround: 'training', escortAgency: 'escort', seclusionRoom: 'seclusion' } as const;
const milestones = [1, 5, 10] as const;

export function hallForm(level: number): number {
  for (let i = milestones.length; i > 0; i--) if (level >= milestones[i - 1]) return i;
  return 0;
}

export function nextHallForm(level: number): number | undefined {
  return milestones.find(at => level < at);
}

export function hallSprite(id: B.HallId, level: number) {
  const form = hallForm(level);
  return form ? sprites.yard[halls[id]][form - 1] : sprites.hall[`hall-${halls[id]}`];
}

const duties = [
  { key: 'sweep', x: 0.115, interval: 225, frames: [0, 1, 2, 1, 0, 1, 2, 3, 3, 3] },
  { key: 'walk', x: 0.49, interval: 150, frames: [0, 1, 2, 3] },
  { key: 'practice', x: 0.714, interval: 310, frames: [0, 0, 1, 2, 2, 3, 3] },
  { key: 'read', x: 0.89, interval: 700, frames: [0, 0, 1, 2, 2, 3, 2] },
] as const;

export function residentPose(tier: number, ms: number, calm: boolean) {
  const { key, x, frames, interval } = duties[tier];
  const frame = calm ? 0 : frames[Math.floor(ms / interval) % frames.length];
  const route = !calm && key === 'walk' ? (ms % 9600) / 4800 : null;
  return {
    sprite: sprites.yard[key][frame],
    x: route === null ? x : 0.29 + 0.32 * (1 - Math.abs(route - 1)),
    flip: route !== null && route >= 1,
    // 빗자루 끝이 움직여도 두 발의 중심은 같은 자리에 둔다.
    anchor: key === 'sweep' ? [0.25, 0.4, 0.44, 0.38][frame] : 0.5,
    scale: key === 'read' ? 0.68 : 1,
  };
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(54,35,24,.23)';
  ctx.fill();
}

/** 각 계층에서 한 명씩만 앞에 세운다. 아직 그림이 없으면 무대의 기존 대열에 남긴다. */
export function drawResidents(ctx: CanvasRenderingContext2D, disciples: readonly number[], ms: number, calm: boolean,
  left: number, base: number, span: number, height: number): number {
  let shown = 0;
  for (let tier = 0; tier < duties.length; tier++) {
    if (!(disciples[tier] > 0)) continue;
    let pose = residentPose(tier, ms, calm);
    let image = sceneImage(pose.sprite.file);
    if (!image && !calm) {
      const still = residentPose(tier, 0, true);
      image = sceneImage(still.sprite.file);
      pose = { ...still, x: pose.x, flip: pose.flip };
    }
    if (!image) continue;
    const h = height * pose.scale * image.naturalHeight / 250;
    const w = height * pose.scale * image.naturalWidth / 250;
    const x = left + span * (tier === 0 && !disciples[1] ? 0.32 : pose.x);
    const y = base - (tier === 1 ? height * 0.27 : 0);
    ctx.save();
    ctx.translate(x, y);
    if (pose.flip) ctx.scale(-1, 1);
    shadow(ctx, 0, 0, height * 0.3);
    ctx.drawImage(image, -pose.anchor * w, -h, w, h);
    ctx.restore();
    shown++;
  }
  return shown;
}

// 계절별 꽃잎과 낙엽, 눈. 움직임 줄이기에서는 풍경 원화만 남긴다.
function drift(ctx: CanvasRenderingContext2D, w: number, h: number, file: string, ms: number, strength: number): void {
  const snow = file === 'yard-winter.webp';
  ctx.fillStyle = snow ? '#fff' : file === 'yard-spring.webp' ? '#ffb3ba' : file === 'yard-summer.webp' ? '#6f983e' : '#c4531e';
  ctx.globalAlpha = 0.8 * strength;
  for (let i = 0; i < (snow ? 52 : 15); i++) {
    const t = ms / (7300 + (i * 671) % 4900) + i * 0.317;
    const x = ((i * 0.619 + 0.08 * Math.sin(t * 4) + 1) % 1) * w;
    const y = (t % 1) * h;
    const radius = (1 + i % 3 * 0.36) * Math.max(0.7, h / 270);
    ctx.beginPath();
    ctx.ellipse(x, y, radius * (snow ? 1 : 2), radius, t * 7, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** 전각과 제자까지 모두 그렸으면 정지 화면을 그대로 둘 수 있다. */
export function drawYard(canvas: HTMLCanvasElement, state: G.GameState, landscape: string, selected: B.HallId,
  ms: number, calm: boolean, builtAt: number, sky: YardBlend): boolean {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return false;
  const ratio = Math.min(window.devicePixelRatio, 2, 1800 / w);
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const light = skyWeights(sky);
  const time = calm ? 0 : ms/1000;
  const lit: HallLight[] = [];
  let ready = sky.current.image.complete && sky.current.image.naturalWidth > 0;
  yardBackdrop(ctx, sky, light, w, h, time);

  for (const [i, id] of B.HALL_ORDER.entries()) {
    const open = G.hallUnlocked(state, id);
    const level = open ? state.halls[id] : 0;
    const built = sceneImage(hallSprite(id, level).file);
    if (!built) ready = false;
    const art = built ?? sceneImage(hallSprite(id, 0).file);
    if (!art) continue;
    const x = w * (i + 0.5) / 3;
    const base = h * 0.735;
    const scale = Math.min(w * [0.196, 0.222, 0.264, 0.304][hallForm(level)] / art.naturalWidth, h * 0.64 / art.naturalHeight);
    const width = scale * art.naturalWidth;
    const height = scale * art.naturalHeight;
    if (built && level) lit.push({ id, form: hallForm(level), x, base, width, height });
    ctx.save();
    if (id === selected && open) {
      const radius = Math.max(width * 0.7, height * 0.76);
      const y = base - height * 0.41;
      const aura = ctx.createRadialGradient(x, y, 0, x, y, radius);
      aura.addColorStop(0, '#ffcf6e');
      aura.addColorStop(0.65, '#fff1b5aa');
      aura.addColorStop(1, '#fff1b500');
      ctx.fillStyle = aura;
      ctx.globalAlpha = 1 - light.night*.63 - light.rain*.4;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (light.rain && built && level) {
      // 젖은 돌바닥에만 처마와 기둥이 비친다.
      ctx.save();
      ctx.translate(x, base);
      ctx.scale(1,-.5);
      ctx.globalAlpha = .21 * light.rain;
      ctx.drawImage(art, -width/2, -height, width, height);
      ctx.restore();
    }
    ctx.globalAlpha = !open ? 0.32 : level === 0 ? 0.7 : 1;
    shadow(ctx, x, base, width * 0.46);
    ctx.drawImage(art, x - width / 2, base - height, width, height);
    if (!calm && id === selected && ms - builtAt < 850) {
      const t = (ms - builtAt) / 850;
      ctx.fillStyle = '#fff6b0';
      ctx.globalAlpha = 1 - t;
      for (let k = 0; k < 22; k++) {
        const dx = width * ((k * 0.618 % 1) - 0.5);
        const dy = height * (0.1 + t * (0.55 + k % 6 * 0.12));
        ctx.fillRect(x + dx, base - dy, 2, 4);
      }
    }
    ctx.restore();
  }
  const shown = drawResidents(ctx, state.disciples, ms, calm, 0, h * 0.948, w, Math.min(w * 0.151, h * 0.282));
  if (!calm && light.rain < 1) drift(ctx, w, h, landscape, ms, 1-light.rain);
  yardLighting(ctx, light, lit, w, h, time, calm);
  return ready && (!calm || shown === duties.filter((_, i) => state.disciples[i] > 0).length);
}
