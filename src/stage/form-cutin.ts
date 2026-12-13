import { CUTIN_MS, type CutinFrame } from './juice';

const phoenix = { paper: '#1e0d0a', rim: '#ffb544', light: '#fff1c6', shadow: '#9f3412', eye: [.707, .525] };
const dragon = { paper: '#071927', rim: '#57e2e7', light: '#e2ffff', shadow: '#165884', eye: [.736, .533] };

export interface FormCard {
  born: number;
  label: string;
  damage: string;
  quiet: boolean;
  duration: number;
  image?: HTMLImageElement;
}

/** 자동 비무는 1.5초 뒤에 이어진다. 절초가 마지막 일격이면 보상도 볼 수 있게 조금 일찍 걷는다. */
export function finishCutin(age: number) {
  return Math.min(CUTIN_MS, Math.max(620, age + 240));
}

/** 큰 인물이 서는 무대에서는 체력과 시계도 함께 줄여 두 얼굴이 드러나게 한다. */
export function bandScale(width: number, alpha: number) {
  return 1 - .37 * Math.max(0, Math.min(1, (width - 410) / 195)) * alpha;
}

/** 대결 띠 아래에서 펼쳤다가 얇은 띠로 접는다. */
export function bannerLayout(width: number, age = 0, painted = true, alpha = 1) {
  const span = Math.min(painted ? 744 : 430, width * .96);
  const left = (width - span) / 2;
  const picture = painted && width >= 230;
  const open = picture ? Math.max(0, 1 - Math.max(0, age - 165) / 315) ** 2 : 0;
  const height = picture ? Math.min(span * .218, 60 + 10 * open) : 54;
  const top = 67 * bandScale(width, picture ? alpha : 0);
  const seal = Math.max(14, Math.min(25, span * .059));
  const labelX = span * (picture ? .752 : .47);
  // 기울어진 낙관의 오른쪽 끝과 마지막 2칸의 이동량까지 비운다.
  const maxText = Math.min(span * (picture ? .33 : .59), (span * .97 - labelX - seal * 1.28 - 2) * 2);
  return { left, span, top, height, open, picture, labelX, maxText, seal };
}

type Layout = ReturnType<typeof bannerLayout>;
type Palette = typeof phoenix;

/** 3:1 원화를 눈높이에 맞춰 자른다. 작은 화면에서는 두 눈이 모두 남도록 양옆 여백을 먼저 덜어 낸다. */
export function portraitBox(layout: Layout, drift: number) {
  const width = Math.max(layout.height * 3, layout.span * .659);
  const x = layout.span * .653 - width + drift;
  const y = layout.height * .5 - width / 3 * .462;
  return { x, y, width, height: width / 3 };
}

function paintPortrait(ctx: CanvasRenderingContext2D, image: HTMLImageElement, layout: Layout, colors: Palette,
  age: number, drift: number) {
  const box = portraitBox(layout, drift);
  ctx.drawImage(image, box.x, box.y, box.width, box.height);
  const shade = ctx.createLinearGradient(layout.span * .557, 0, layout.span * .656, 0);
  shade.addColorStop(0, colors.paper + '00');
  shade.addColorStop(1, colors.paper);
  ctx.fillStyle = shade;
  ctx.fillRect(layout.span * .557, 0, layout.span * .45, layout.height);
  // 주인공의 눈에서 한 번 빛나는 수평선. 눈과 같은 원화 좌표를 따라간다.
  const peak = Math.max(0, 1 - Math.abs(age - 165) / 119);
  if (peak <= 0) return;
  const x = box.x + box.width * colors.eye[0];
  const y = box.y + box.height * colors.eye[1];
  const r = Math.min(layout.span * .12, 65) * peak;
  ctx.save();
  ctx.translate(x, y);
  const glint = ctx.createLinearGradient(-r, 0, r, 0);
  glint.addColorStop(0, colors.rim + '00');
  glint.addColorStop(.5, '#fffef3');
  glint.addColorStop(1, colors.rim + '00');
  ctx.fillStyle = glint;
  ctx.globalAlpha *= peak * .86;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(-2, -1);
  ctx.lineTo(0, -5);
  ctx.lineTo(2, -1);
  ctx.lineTo(r, 0);
  ctx.lineTo(1, 1);
  ctx.lineTo(0, 5);
  ctx.lineTo(-1, 1);
  ctx.fill();
  ctx.restore();
}

function paintEdges(ctx: CanvasRenderingContext2D, layout: Layout, colors: Palette, age: number) {
  const { span, height } = layout;
  const light = ctx.createLinearGradient(0, 0, span, 0);
  light.addColorStop(0, colors.shadow);
  light.addColorStop(Math.min(.93, .14 + age / 620), colors.light);
  light.addColorStop(1, colors.rim);
  ctx.fillStyle = light;
  for (const sign of [-1, 1]) {
    ctx.save();
    if (sign < 0) { ctx.translate(span, height); ctx.scale(-1, -1); }
    ctx.fillRect(0, 1, span, 1.5);
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha *= .67;
    ctx.fillRect(span * .48, 4, span * .52, .7);
    // 사선 사이로 흐르는 짧은 금실. 가운데 초식의 글자와 얼굴은 피한다.
    for (let i = 0; i < 11; i++) {
      const t = (i * .618 + age / (530 + i * 35)) % 1;
      const x = t * span;
      const y = 5 + (i * 17 % 8);
      ctx.globalAlpha = alpha * Math.sin(t * Math.PI) * .48;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6 - i * 3, y + 1);
      ctx.lineTo(x, y - 1);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** 무대의 흔들림 밖에서 한 번만 그린다. 절초 이름과 피해 수치는 실제 사건에서 가져온다. */
export function drawFormBanner(ctx: CanvasRenderingContext2D, width: number, age: number, frame: CutinFrame,
  cut: FormCard, immortal: boolean, sealArt: HTMLCanvasElement | null,
  fonts: { brush: string; print: string }) {
  const colors = immortal ? dragon : phoenix;
  const image = cut.quiet ? undefined : cut.image;
  const layout = bannerLayout(width, age, !!image, frame.alpha);
  const { span, left, height, top, labelX, maxText, seal, picture, open } = layout;
  const slant = Math.min(26, span * .042);
  ctx.save();
  if (picture && open > 0) {
    const focus = ctx.createLinearGradient(0, 60, 0, 311);
    focus.addColorStop(0, colors.paper + '00');
    focus.addColorStop(.36, colors.paper + '87');
    focus.addColorStop(1, colors.paper + '2a');
    ctx.globalAlpha = frame.alpha * open;
    ctx.fillStyle = focus;
    ctx.fillRect(0, 60, width, 260);
  }
  ctx.translate(left, top);
  ctx.globalAlpha = frame.alpha;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(slant, 0);
  ctx.lineTo(span, 0);
  ctx.lineTo(span - slant, height);
  ctx.closePath();
  ctx.clip();
  const sweep = frame.reveal * (span + slant);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(sweep, 0);
  ctx.lineTo(sweep - slant, height);
  ctx.lineTo(0, height);
  ctx.clip();
  const backdrop = ctx.createLinearGradient(0, 0, span, 0);
  backdrop.addColorStop(0, colors.paper);
  backdrop.addColorStop(.74, colors.paper);
  backdrop.addColorStop(1, colors.shadow);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, span, height);
  if (picture && image) {
    paintPortrait(ctx, image, layout, colors, age, frame.drift);
    paintEdges(ctx, layout, colors, age);
  } else {
    ctx.fillStyle = colors.rim;
    ctx.fillRect(0, 1, span, 1);
    ctx.fillRect(0, height - 2, span, 1);
  }
  const titleSize = Math.min(46, Math.max(25, height * .56));
  const titleY = height * .365;
  const x = labelX + frame.drift * .42;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${titleSize}px ${fonts.brush}`;
  const textW = Math.min(ctx.measureText(cut.label).width, maxText);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.paper;
  ctx.strokeText(cut.label, x, titleY, textW);
  ctx.fillStyle = '#fff9df';
  ctx.fillText(cut.label, x, titleY, textW);
  ctx.font = `700 ${Math.min(16, Math.max(12, height * .193))}px ${fonts.print}`;
  ctx.fillStyle = colors.light;
  ctx.fillText(`피해 ${cut.damage}`, x + seal * .23, height * .755, maxText);
  ctx.translate(x + textW / 2 + seal * .74, titleY);
  ctx.rotate(-.075);
  if (sealArt) ctx.drawImage(sealArt, -seal / 2, -seal / 2, seal, seal);
  else {
    ctx.fillStyle = '#ac3524';
    ctx.fillRect(-seal / 2, -seal / 2, seal, seal);
  }
  ctx.font = `700 ${seal * .68}px ${fonts.print}`;
  ctx.fillStyle = '#fff9df';
  ctx.fillText('絶', 0, .5);
  ctx.restore();
}
