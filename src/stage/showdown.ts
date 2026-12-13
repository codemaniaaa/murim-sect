import { foeRank, foeTitle } from '../core/game';
import type { Arena, RivalId } from './arena';
import { bandScale, type FormCard } from './form-cutin';
import { cutinFrame, type CutinFrame } from './juice';

export const SHOWDOWN_MS = 1550;

// 원화마다 눈높이가 조금씩 다르다. 주인공과 상대의 시선을 같은 선에 놓는다.
const eyes: Record<RivalId, [number, number]> = {
  king: [.54, .47], star: [.51, .41], emperor: [.53, .37],
  lord: [.49, .36], sage: [.48, .36], yaksha: [.44, .44],
};

export function showdownLayout(width: number, immortal: boolean, id: RivalId, frame: CutinFrame) {
  const span = Math.min(width * .966, 840);
  // 넓은 무대에서는 전신 그림도 커진다. 두 무인의 머리 위로 띠를 접는다.
  const height = Math.min(84 - (1 - bandScale(width, 1)) * 61, span * .198);
  const top = 67 * bandScale(width, frame.alpha);
  const drift = frame.drift * Math.min(1, span / 530);
  const face = (eye: [number, number], right: boolean) => {
    const ratio = right ? 960 / 312 : 3;
    const w = Math.max(span * .61, height * ratio * 1.55);
    const gaze = span * (right ? .772 : .228) + drift * (right ? -1 : 1);
    return { x: gaze - w * eye[0], y: height / 2 - w / ratio * eye[1], w, h: w / ratio };
  };
  return { span, top, height, left: (width - span) / 2,
    hero: face(immortal ? [.733, .536] : [.707, .524], false), rival: face(eyes[id], true) };
}

/** 절초로 시작해도 같은 자리에서 두 시선을 보여 준다. 판정이나 초식이 지나간 뒤 대면을 재개하지 않는다. */
export function openingFrame(age: number, formAge?: number, duration?: number) {
  if (age < 0) return null;
  if (formAge === undefined) return cutinFrame(age, SHOWDOWN_MS);
  if (age - formAge >= SHOWDOWN_MS) return null;
  // 진행 중인 대치에서 절초를 누를 때에는 이미 펼쳐진 양쪽 얼굴을 다시 접지 않는다.
  const form = cutinFrame(formAge, duration);
  const opening = cutinFrame(age, SHOWDOWN_MS);
  if (!opening || !form || formAge >= 180) return form;
  return {
    reveal: Math.max(opening.reveal, form.reveal),
    alpha: Math.max(opening.alpha, form.alpha),
    drift: Math.max(opening.drift, form.drift),
  };
}

export function drawShowdown(ctx: CanvasRenderingContext2D, width: number, immortal: boolean,
  foe: number, arena: Arena, hero: HTMLImageElement, rival: HTMLImageElement, frame: CutinFrame,
  card: FormCard | null, brush: string, print: string) {
  const layout = showdownLayout(width, immortal, arena.id, frame);
  const { left, top, span, height } = layout;
  const mid = span / 2;
  const half = Math.min(107, span * .154);
  const tilt = height * .22;
  ctx.save();
  ctx.translate(left, top);
  ctx.globalAlpha = frame.alpha;
  ctx.beginPath();
  ctx.moveTo(tilt, 0);
  ctx.lineTo(span, 0);
  ctx.lineTo(span - tilt, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();
  const gap = mid * (1 - frame.reveal);
  ctx.beginPath();
  ctx.rect(0, 0, mid - gap, height);
  ctx.rect(mid + gap, 0, mid - gap, height);
  ctx.clip();
  ctx.fillStyle = '#12131b';
  ctx.fillRect(0, 0, span, height);
  for (const right of [false, true]) {
    const { x, y, w, h } = right ? layout.rival : layout.hero;
    ctx.save();
    ctx.beginPath();
    ctx.rect(right ? mid : 0, 0, mid, height);
    ctx.clip();
    ctx.drawImage(right ? rival : hero, x, y, w, h);
    ctx.restore();
  }

  // 가운데 먹빛 바탕이 양쪽으로 번지며 눈과 글자 사이의 잔머리만 덮는다.
  const wash = ctx.createLinearGradient(mid - half * 1.65, 0, mid + half * 1.65, 0);
  const paper = immortal ? '#08152b' : '#1f1010';
  wash.addColorStop(0, paper + '00');
  wash.addColorStop(.25, paper);
  wash.addColorStop(.75, paper);
  wash.addColorStop(1, paper + '00');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, span, height);

  const rim = ctx.createLinearGradient(0, 0, span, 0);
  rim.addColorStop(0, immortal ? '#51e8fb' : '#ec9224');
  rim.addColorStop(.5, '#fff5ba');
  rim.addColorStop(1, arena.color);
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, span, 2);
  ctx.fillRect(0, height - 2, span, 2);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(mid + half * side, height / 2);
    ctx.transform(1, 0, -.23, 1, 0, 0);
    ctx.fillRect(-.55, -height / 2, 1.1, height);
    ctx.fillRect(4 * side, -height / 2, .6, height);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff6db';
  const label = card?.label ?? foeTitle(foe);
  const sub = card ? `피해 ${card.damage}` : `${foeRank(foe)}위 · ${arena.name}`;
  ctx.font = `400 ${Math.round(height * .615)}px ${brush}`;
  ctx.fillText(label, mid + 1, height * .36, half * 1.78);
  ctx.fillStyle = immortal ? '#a2f9ff' : '#ffdb94';
  ctx.font = `700 ${Math.round(height * .208)}px ${print}`;
  ctx.fillText(sub, mid - 2, height * .756, half * 1.75);
  ctx.restore();
}
