import { sceneImage } from './scene-image';
import { cover, gateFiles, gateFrame, halo, lightDust, pilgrim, turn, type Brush } from './zenith';

// 원화(1024×1536)의 두 문짝. 문 안쪽으로 돌아가는 각도에 맞춰 빗장 쪽이 멀어지고 낮아진다.
const LEFT = 279, RIGHT = 746, TOP = 397, BOTTOM = 1155;
const MIDDLE = 512.5;
const HALF = MIDDLE - LEFT;
const HEIGHT = BOTTOM - TOP;

export function doorPoint(amount: number, t: number) {
  const theta = amount * Math.PI * 0.485;
  const depth = t * HALF * Math.sin(theta);
  const scale = 970 / (970 + depth);
  const x = HALF - (1 - t * Math.cos(theta)) * HALF * scale;
  const y = (1 - scale) * HEIGHT / 2;
  return { x, y, h: HEIGHT * scale };
}

/** 정면으로 바라본 문을 기둥 쪽 경첩에서 안으로 연다. 문턱과 기둥은 원래 자리에 둔다. */
function door(ctx: Brush, gate: HTMLImageElement, beyond: HTMLImageElement, opening: number) {
  ctx.drawImage(gate, 0, 0, 1024, 1536);
  if (opening === 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(LEFT, TOP, RIGHT - LEFT, HEIGHT);
  ctx.clip();
  ctx.drawImage(beyond, LEFT - 20, TOP, RIGHT - LEFT + 40, HEIGHT);
  const steps = 56;
  const ratio = gate.naturalWidth / 1024;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side === -1 ? LEFT : RIGHT, TOP);
    ctx.scale(-side, 1);
    let prev = doorPoint(opening, 0);
    for (let i = 1; i <= steps; i++) {
      const current = doorPoint(opening, i / steps);
      const src = side === -1 ? LEFT + HALF * (i - 1) / steps : RIGHT - HALF * i / steps;
      const width = current.x - prev.x;
      // 오른쪽 문짝의 한 조각도 무늬가 좌우로 이어지게 원래 방향으로 그린다.
      ctx.save();
      ctx.translate(side === -1 ? prev.x : current.x, prev.y);
      ctx.scale(-side, 1);
      ctx.drawImage(gate, src * ratio, TOP * ratio, HALF * ratio / steps, HEIGHT * ratio, 0, 0, width + 0.75, prev.h);
      ctx.restore();
      prev = current;
    }
    ctx.fillStyle = '#ffe695';
    ctx.fillRect(prev.x, prev.y, 4, prev.h);
    ctx.restore();
  }
  ctx.restore();
}

/** 선방 1위를 꺾은 뒤 수련 무대에 남는 문도 끝맺음과 같은 원화를 쓴다. */
export function openedGate(ctx: Brush, x: number, bottom: number, height: number) {
  const gate = sceneImage(gateFiles[1]);
  const beyond = sceneImage(gateFiles[2]);
  if (!gate || !beyond) return false;
  ctx.save();
  ctx.translate(x - height / 3, bottom - height);
  ctx.scale(height / 1536, height / 1536);
  ctx.drawImage(gate, 0, 0, 1024, 1536);
  ctx.drawImage(beyond, LEFT, TOP, RIGHT - LEFT, HEIGHT);
  halo(ctx, MIDDLE, 848, 420, '#fffeceb3');
  ctx.restore();
  return true;
}

export function drawParadise(ctx: Brush, w: number, h: number, ms: number, calm: boolean, narrow: boolean) {
  const [sky, gate, beyond, hero] = gateFiles.map(file => sceneImage(file));
  if (!sky || !gate || !beyond || !hero) return false;
  const frame = gateFrame(ms, calm);
  const x = w * (narrow ? 0.5 : 0.271);
  const height = Math.min(h * (narrow ? 0.84 : 0.92), w * (narrow ? 1.31 : 0.815)) * (0.89 + 0.11 * frame.approach);
  const base = h * (narrow ? 0.83 : 0.957);
  ctx.save();
  cover(ctx, sky, w, h, 0.55);
  halo(ctx, x, base - height * 0.45, height * 0.65, '#fff1b7cf');
  ctx.translate(x - height / 3, base - height);
  ctx.scale(height / 1536, height / 1536);
  door(ctx, gate, beyond, frame.opening);
  if (frame.light > 0) {
    ctx.save();
    ctx.translate(MIDDLE, 804);
    ctx.globalAlpha = frame.light;
    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 0, 0, 590, '#ffd477bc');
    ctx.rotate(frame.time / 10150);
    ctx.fillStyle = '#ffe49344';
    for (let i = 0; i < 28; i++) {
      ctx.rotate(turn / 28);
      const reach = 520 + 90 * (i % 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(reach, 15);
      ctx.lineTo(reach, -15);
      ctx.fill();
    }
    ctx.restore();
  }
  pilgrim(ctx, hero, MIDDLE, 1504, 319);
  lightDust(ctx, MIDDLE, 1470, 1220, frame.time, 112);
  ctx.restore();
  return true;
}
