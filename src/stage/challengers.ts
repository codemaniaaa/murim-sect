import * as B from '../core/balance';
import * as G from '../core/game';
import figures from './challengers.json';

// 한 경지의 마지막 일반 상대. 별호는 그림과 함께 표시하며 기존 서열과 칭호는 그대로 쓴다.
const masters = [
  ['적풍객', '#b23d24'], ['청립', '#27719d'], ['취송자', '#607435'], ['월영', '#53567e'],
  ['홍면', '#a12a24'], ['설화', '#99677e'], ['창해검', '#1d5390'], ['금봉', '#227462'],
  ['적각', '#bd5428'], ['빙람', '#4c81b1'], ['금린', '#bb761a'], ['녹우', '#287952'],
  ['염라', '#c03720'], ['백염', '#ae4942'], ['자뢰', '#7447a0'], ['벽해', '#155a90'],
] as const;
const firstMaster = 2 * B.FOE_KIND_ORDER.length * 3;
// 초상에서 눈이 놓인 높이. 비무첩과 달리 입장할 때는 얼굴의 일부만 보인다.
const gaze = [.375, .39, .275, .37, .29, .37, .31, .315, .32, .33, .30, .35, .275, .29, .29, .29];
const roster = new Map(masters.map(([name, color], index) => {
  const heaven = index >= B.REALM_NAMES.length;
  const local = heaven ? index - B.REALM_NAMES.length : index;
  const foe = G.MASTER_FOES[index];
  const realm = (heaven ? B.IMMORTAL_REALM_NAMES : B.REALM_NAMES)[local];
  return [foe, { name, color, realm, heaven, sprite: firstMaster + index,
    portrait: `foe-master-${index + 1}.webp`, eye: gaze[index] }] as const;
}));

export function masterFor(foe: number) {
  return roster.get(foe);
}

/** 서열 여섯 칸에 같은 얼굴이 두 번 나오지 않도록 세 명씩 교대한다. */
export function challengerIndex(foe: number) {
  if (G.isFinalFoe(foe)) return;
  const master = masterFor(foe);
  if (master) return master.sprite;
  const heaven = G.immortalFoe(foe);
  const count = B.FOE_KIND_ORDER.length;
  const group = Math.floor((foe - (heaven ? B.IMMORTAL_FOE : 0)) / count);
  // 입문의 산적과 마지막 태고 야차는 본래 모습이다.
  if (group % 2 !== (heaven ? 0 : 1)) return;
  return (G.foeTier(foe) * 2 + Number(heaven)) * count + foe % count;
}

export const challengerSprites = figures.map(figure => ({ ...figure, sourceHeight: figure.height }));

/** 입장하는 첫 한 호흡 동안만 그린다. 재대결과 대회, 연출 줄이기에서는 기존 무대를 유지한다. */
export function arrivingMaster(duel: Pick<G.DuelState, 'foe' | 'repeat' | 'tour'>, elapsed: number, calm: boolean) {
  if (!calm && !duel.tour && !duel.repeat && elapsed >= 0 && elapsed < 1.05) return masterFor(duel.foe);
}

export function drawArrival(ctx: CanvasRenderingContext2D, master: NonNullable<ReturnType<typeof masterFor>>,
  x: number, ground: number, fit: number, elapsed: number, ring: CanvasImageSource | null) {
  const p = elapsed / 1.05;
  const alpha = Math.min(1, p * 8, (1 - p) * 2);
  const ease = 1 - (1 - p) ** 3;
  const dir = master.heaven ? -1 : 1;
  ctx.save();
  ctx.translate(x, ground - 93 * fit);
  ctx.scale(fit, fit);
  // 무인의 뒤로 번지는 둥근 먹 자국. 선계에서는 금빛 별이 궤도를 따라 솟는다.
  const r = 56 + ease * 41;
  const wash = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
  wash.addColorStop(0, master.color);
  wash.addColorStop(0.75, master.color + 'bb');
  wash.addColorStop(1, master.color + '00');
  ctx.globalAlpha = alpha * 0.75;
  ctx.fillStyle = wash;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.rotate(dir * ease * 2.8);
  if (ring) ctx.drawImage(ring, -r, -r, r * 2, r * 2);
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, 1.96 * ease);
    ctx.arc(0, 0, r - 14, 1.96 * ease, 0, true);
    ctx.fillStyle = master.color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, 0, 1.75 * ease);
    ctx.strokeStyle = '#ffeaac';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  for (let i = 0; i < 18; i++) {
    ctx.rotate(2.4);
    ctx.globalAlpha = alpha * (0.5 + (i % 4) / 6);
    ctx.fillStyle = i % 3 ? '#ffdc76' : master.color;
    const d = r - 27 + (i % 5) * 9 * ease;
    if (master.heaven) {
      ctx.fillRect(d - 1, -6, 2, 12);
      ctx.fillRect(d - 4, -1, 8, 2);
    } else {
      ctx.beginPath();
      ctx.ellipse(d, 0, 2.4, 6, 0.7, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** 좁은 무대에서는 대결 띠의 긴 이름이 생략되므로 발아래 남는 종이에 별호를 적는다. */
export function drawMasterName(ctx: CanvasRenderingContext2D, master: NonNullable<ReturnType<typeof masterFor>>,
  x: number, ground: number, elapsed: number, brush: CanvasImageSource | null, font: string) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, elapsed * 7, (1.05 - elapsed) * 5);
  ctx.translate(x, ground + 18);
  if (brush) ctx.drawImage(brush, -78, -16, 156, 32);
  else {
    ctx.fillStyle = '#131a28';
    ctx.fillRect(-66, -13, 132, 26);
  }
  ctx.fillStyle = '#ffdc96';
  ctx.font = `22px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${master.realm} · ${master.name}`, 0, 0, 114);
  ctx.restore();
}
