import type { GameEvent } from '../core/game';
import { sceneImage } from './scene-image';
import sprites from './sprites.json';

export const panoramas = [
  { id: 'sect-open', at: 1, name: '첫 제자', line: '소하가 산문을 넘었다.', alt: '쌍봉에 해가 뜨고, 매화 핀 작은 산문에 소하가 서 있다.' },
  { id: 'sect-hundred', at: 100, name: '백인 문파', line: '백 명의 기합이 산을 울렸다.', alt: '푸른 깃발 아래 늘어선 제자들이 한 호흡에 권법을 펼친다.' },
  { id: 'sect-five-hundred', at: 500, name: '오백 문도', line: '산등성이마다 우리 문파의 처마가 이어졌다.', alt: '노을 진 대전각 아래 수백 명이 좌선하고 붉은 깃발이 나부낀다.' },
] as const;
export type Panorama = typeof panoramas[number];
const newestFirst = [...panoramas].reverse();

/** 지난 저장과 폐관 중 지나온 장면은 지금의 제자 수만으로 복원한다. */
export function panoramaAt(count: number): Panorama | undefined {
  return newestFirst.find(scene => count >= scene.at);
}

/** 한꺼번에 여럿을 들이면 가장 큰 마당만 펼친다. 업적 보상 수령 여부는 보지 않는다. */
export function newPanorama(events: readonly GameEvent[], before: number) {
  return newestFirst.find(scene => scene.at > before &&
    events.some(e => e.type === 'achievement' && e.id === scene.id));
}

/** 장대와 매듭은 고정하고, 천 끝으로 갈수록 바람을 늦게 받는다. */
function pennant(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, red: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h, h);
  ctx.fillStyle = '#55321f';
  ctx.fillRect(-.01, -1, .02, 1);
  ctx.fillStyle = '#dfae58';
  ctx.beginPath();
  ctx.arc(0, -1, .025, 0, 2 * Math.PI);
  ctx.fill();
  const edge = (u: number) => -.93 + u * (.08 + .045 * Math.sin(t * 3.3 - u * 6 + x));
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) ctx.lineTo(.42 * i / 12, edge(i / 12));
  ctx.lineTo(.34, edge(1) + .07);
  for (let i = 12; i >= 0; i--) ctx.lineTo(.42 * i / 12, edge(i / 12) + .14);
  ctx.closePath();
  ctx.fillStyle = red ? '#b42a1a' : '#213f70';
  ctx.fill();
  ctx.lineWidth = .008;
  ctx.strokeStyle = '#edc271';
  ctx.stroke();
  ctx.restore();
}

/** 앞줄부터 반 박자씩 팔을 펼친다. 발 위치는 각 자세의 원화 기준점에 맞춘다. */
export function formation(ctx: CanvasRenderingContext2D, scene: Panorama, x: number, y: number,
  span: number, height: number, ms: number, calm: boolean) {
  if (scene.at === 1) return;
  const large = scene.at === 500;
  const count = large ? 9 : 5;
  const t = calm ? 0 : ms / 1000;
  pennant(ctx, x - span * .07, y, height * 1.48, t, large);
  if (large) pennant(ctx, x + span * 1.07, y, height * 1.48, t, large);
  for (let i = 0; i < count; i++) {
    const beat = Math.floor((t * 3.6 + 12 - i * .16) % 12);
    const frame = calm ? 1 : [0, 0, 1, 1, 2, 2, 2, 1, 3, 3, 0, 0][beat];
    const pose = sprites.yard.practice[frame];
    const image = sceneImage(pose.file);
    if (!image) continue;
    const cx = x + span * (i + .5) / count;
    const w = height * pose.width / 258;
    const h = height * pose.height / 258;
    ctx.fillStyle = '#2a162455';
    ctx.beginPath();
    ctx.ellipse(cx, y, height * .27, height * .046, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(image, cx - w * pose.anchorX, y - h, w, h);
  }
}

/** 세 폭의 원화 모두 1680×700의 같은 좌표를 쓴다. 구름은 산허리, 향연은 석난간에서 피어난다. */
export function drawProsperity(canvas: HTMLCanvasElement, scene: Panorama, ms: number) {
  const ctx = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!ctx || !width || !height) return;
  const ratio = Math.min(window.devicePixelRatio, 2, 1680 / width);
  if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
  if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const k = Math.max(canvas.width / 1680, canvas.height / 700);
  ctx.setTransform(k, 0, 0, k, (canvas.width - 1680 * k) / 2, (canvas.height - 700 * k) / 2);
  const t = ms / 1000;
  const cloud = sceneImage('fx-cloud-0.webp');
  if (cloud) {
    // 구름 원본은 검은 먹으로 된 마스크다. 구름만 그린 뒤 햇빛을 받은 색을 입힌다.
    ctx.globalAlpha = .56;
    ctx.drawImage(cloud, 490 + 85 * Math.sin(t * .24), 131, 640, 82);
    ctx.drawImage(cloud, 1180 + 120 * Math.sin(t * .18 - .6), 82, 560, 75);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = scene.at === 500 ? '#fff0c9' : '#fffdf4';
    ctx.fillRect(0, 0, 1680, 700);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (scene.at > 1) {
    // 100명 때는 양옆에 여백을 남기고, 500명 때는 대전 앞까지 대열을 넓힌다.
    if (scene.at === 100) formation(ctx, scene, 706, 635, 507, 102, ms, false);
    else formation(ctx, scene, 566, 633, 748, 93, ms, false);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const wave = Math.sin(t * 1.8 + i * .51) * 23;
      ctx.beginPath();
      ctx.moveTo(1405 + i * 2, 499);
      ctx.bezierCurveTo(1427 + wave, 431, 1340 - wave, 430, 1390 + wave, 363);
      ctx.strokeStyle = '#fff6da33';
      ctx.lineWidth = 3 + 2 * i;
      ctx.stroke();
    }
  }
  for (let i = 0; i < 22; i++) {
    const p = (t / (5 + i % 6) + i * .173) % 1;
    const x = ((i * 627) % 1800) - 130 + 160 * p + 35 * Math.sin(i + p * 7);
    ctx.fillStyle = scene.at === 1 ? '#ffbdce' : scene.at === 100 ? '#d9dc88' : '#e7501b';
    ctx.globalAlpha = Math.min(.92, p * 8, (1 - p) * 8);
    ctx.beginPath();
    ctx.ellipse(x, p * 700, 3 + i % 5, 1.8, i + t * 2, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
