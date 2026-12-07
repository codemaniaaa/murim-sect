/**
 * 화면 크기. 창이 클수록 화면 전체를 키워서 큰 모니터에서도 작아 보이지 않게 한다.
 * 스타일의 길이가 모두 rem이라서 뿌리의 글자 크기 하나만 바꾸면 된다.
 * 자동일 때는 화면 한 장이 창에 다 들어오는 가장 큰 크기를 고른다. 직접 고를 수도 있다.
 * 화면 한 장은 머리 줄과 왼쪽 단(무대, 경지, 행동, 무공)이다. 오른쪽 서랍은 그 키에 맞춰 늘고 줄며 안에서 굴린다.
 * 배율을 고른 뒤에 남는 키는 무대가 가져간다. 무대가 커질수록 그림이 화면의 주인공이 된다.
 */

/** 화면 한 장이 차지하는 크기(배율 1일 때의 픽셀). 이 크기가 창에 들어오게 맞춘다 */
const DESIGN_WIDTH = 1680;
/**
 * 화면 한 장의 높이의 바닥값. 잰 높이가 이보다 작으면(갓 시작해서 줄이 적을 때) 이것을 쓴다. 줄이 늘 때마다 화면이 줄지 않게 하려는 것이다.
 * 머리 줄과 왼쪽 단(무대를 1.4배로 셈)을 다 갖춘 높이에 맞춘다. 맨 아래 줄을 걷은 뒤에도 900으로 두었더니
 * 실제 높이(875)보다 커서 2048×983 창에서 배율이 한 단 낮게(1.05) 골라지고 무공 아래가 비었다
 */
const DESIGN_HEIGHT = 875;
/** 무대 캔버스의 높이(배율 1, 키우기 전). src/stage/stage.ts의 HEIGHT와 같다 */
export const STAGE_HEIGHT = 320;
/** 화면 한 장의 키를 셀 때 무대를 이만큼 키운 것으로 본다. 그만큼의 키가 있어야 배율을 올린다 */
const STAGE_ZOOM_GOAL = 1.4;
/** 무대를 키우는 한도. 남는 키는 무대가 다 가져가고, 너비가 모자라면 STAGE_MIN_WIDTH가 먼저 막는다. 1.5로 두었더니 전체 화면에서 무공 아래가 비었다 */
const STAGE_ZOOM_MAX = 1.8;
/**
 * 무대 안의 너비(배율 1, 키운 뒤)가 이보다 좁아질 만큼은 키우지 않는다. 무대는 이보다 좁으면 인물과 막대를 줄여 그리고 서로 붙는다.
 * 1300 창에서 620으로 두었더니 무대 위의 다음 해금이 주인공의 체력 막대를 가렸다
 */
const STAGE_MIN_WIDTH = 760;
/** 자동으로 키우는 한도 */
const AUTO_MAX = 2.5;
/**
 * 화면이 이만큼(배율 1일 때의 픽셀) 넘게 짧아졌을 때만 다시 키운다. 줄 하나가 없어지는 높이다.
 * 글 한 줄이 접혔다 펴지거나 머리 줄의 재화가 두 줄이 됐다 한 줄이 되는 정도(20~42픽셀)로는 배율이 오락가락하지 않는다.
 */
const GROW_DROP = 56;

/** 고를 수 있는 값. 0은 자동이다 */
export const SCALE_CHOICES = [0, 1, 1.25, 1.5, 1.75, 2];

/**
 * 수동 배율을 높였을 때 본문과 확인·닫기 단추가 창 안에 들도록 지키는 최소 논리 크기(배율 1일 때의 픽셀, 17.5rem).
 * 2048×983 같은 넓은 창에서는 200%까지 그대로 쓰고, 360·500px처럼 좁거나 낮은 창에서만 안전한 상한으로 맞춘다
 */
const MIN_MANUAL_WIDTH = 280;
const MIN_MANUAL_HEIGHT = 280;

const STORE_KEY = 'murim-sect-ui-scale';

/**
 * 직접 고른 배율이 좁거나 낮은 창에서 대화창·확인 단추를 밀어내지 않도록 상한을 맞춘다.
 * 1보다 작아지지는 않고, 충분한 창에서는 고른 값 그대로 돌려준다
 */
export function safeManualScale(choice: number, width: number, height: number): number {
  const wanted = Math.max(1, choice);
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) return wanted;
  const fit = Math.min(width / MIN_MANUAL_WIDTH, height / MIN_MANUAL_HEIGHT);
  const cap = Math.max(1, Math.floor(fit * 20 + 1e-9) / 20);
  return Math.max(1, Math.min(wanted, cap));
}

/**
 * 창의 크기에 맞는 배율. 1보다 작아지지는 않는다.
 * needed는 화면 한 장의 실제 높이(배율 1일 때의 픽셀)다. 정해 둔 높이보다 클 때만 쓴다.
 */
export function autoScale(width: number, height: number, needed = DESIGN_HEIGHT): number {
  const fit = Math.min(width / DESIGN_WIDTH, height / Math.max(DESIGN_HEIGHT, needed));
  // 5% 단위로 끊어서 창을 조금 움직일 때마다 화면이 흔들리지 않게 한다
  const stepped = Math.floor(fit * 20) / 20;
  return Math.max(1, Math.min(AUTO_MAX, stepped));
}

/**
 * 자동 배율을 새로 고를 때인가. current는 지금의 배율, target은 지금의 높이에 맞는 배율이다.
 * 줄여야 하면 바로 줄인다. 키우는 것은 화면이 마지막으로 맞춘 때(settled)보다 줄 하나만큼은 짧아졌을 때만 한다.
 * 창의 크기가 바뀌었을 때(resized)는 따지지 않고 새로 고른다.
 */
export function shouldResettle(current: number, target: number, needed: number, settled: number, resized: boolean): boolean {
  if (resized || target < current) return true;
  return target > current && settled - needed >= GROW_DROP;
}

/**
 * 무대를 몇 배로 키울까. room은 창의 높이, rest는 무대를 뺀 화면 한 장의 높이, width는 무대 칸의 너비다(모두 배율 1).
 * 남는 키를 다 쓰되, 무대 안의 그림이 줄어들 만큼 좁아지지 않고 한도를 넘지 않는다.
 */
export function stageZoom(room: number, rest: number, width: number): number {
  const fit = Math.min((room - rest) / STAGE_HEIGHT, width / STAGE_MIN_WIDTH, STAGE_ZOOM_MAX);
  // 1% 단위로 끊는다. 5% 단위로 끊었더니 무공 아래에 20픽셀 남짓이 비었다. 무대는 그리는 배율만 바뀌어서 잘게 끊어도 흔들리지 않는다
  return Math.max(1, Math.floor(fit * 100 + 1e-9) / 100);
}

/**
 * 화면 틀을 잰다. rest는 무대를 뺀 화면 한 장의 높이, width는 무대 칸의 너비다(배율 1일 때의 픽셀).
 * 오른쪽 서랍은 왼쪽 단의 키에 맞춰지므로 셈하지 않는다. 서랍의 책갈피를 넘길 때마다 화면 크기가 바뀌면 안 된다.
 */
export function measureFrame(frame: HTMLElement): { rest: number; width: number } | null {
  const top = frame.querySelector<HTMLElement>('.top');
  const left = frame.querySelector<HTMLElement>('.left');
  const canvas = frame.querySelector<HTMLCanvasElement>('.stage-wrap canvas');
  if (!top || !left || !canvas) return null;
  const style = getComputedStyle(frame);
  const gap = parseFloat(style.rowGap) || 0;
  const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  const scale = currentScale();
  return {
    rest: (pad + top.offsetHeight + left.offsetHeight + gap - canvas.offsetHeight) / scale,
    width: canvas.clientWidth / scale,
  };
}

/** 자동 배율을 마지막으로 고른 때의 화면 높이(배율 1일 때의 픽셀) */
let settledHeight = DESIGN_HEIGHT;

/** 저장해 둔 선택. 없으면 자동(0) */
export function loadChoice(): number {
  try {
    const value = Number(window.localStorage.getItem(STORE_KEY));
    return SCALE_CHOICES.includes(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function saveChoice(choice: number): void {
  try {
    window.localStorage.setItem(STORE_KEY, String(choice));
  } catch {
    // 저장소를 쓸 수 없으면 이번에만 적용된다
  }
}

/** 지금 적용된 배율 */
export function currentScale(): number {
  return Number(document.documentElement.style.getPropertyValue('--ui-scale')) || 1;
}

/**
 * 선택에 맞춰 배율을 적용한다. 자동이면 창의 크기와 화면 틀(frame)의 실제 높이를 본다.
 * resized는 창의 크기나 선택이 바뀌어서 새로 고르는 때다. 내용이 바뀌어서 다시 볼 때는 false를 준다.
 */
export function applyScale(choice: number, frame: HTMLElement | null = null, resized = true): number {
  const measured = frame ? measureFrame(frame) : null;
  let scale = choice;
  if (choice <= 0) {
    // 무대는 바라는 만큼 키운 것으로 셈한다. 무대의 실제 키는 배율을 고른 뒤에 남는 키로 정한다
    const needed = measured ? measured.rest + STAGE_HEIGHT * STAGE_ZOOM_GOAL : DESIGN_HEIGHT;
    const target = autoScale(window.innerWidth, window.innerHeight, needed);
    scale = currentScale();
    if (shouldResettle(scale, target, needed, settledHeight, resized)) {
      scale = target;
      settledHeight = needed;
    } else {
      // 배율을 바꾸지 않고 지나간 가장 긴 높이를 기억해 둔다. 조금씩 길어졌다가 한꺼번에 짧아진 것도 알아본다
      settledHeight = Math.max(settledHeight, needed);
    }
  } else {
    scale = safeManualScale(choice, window.innerWidth, window.innerHeight);
  }
  document.documentElement.style.setProperty('--ui-scale', String(scale));
  if (measured) {
    const zoom = stageZoom(window.innerHeight / scale, measured.rest, measured.width);
    document.documentElement.style.setProperty('--stage-zoom', String(zoom));
  }
  return scale;
}

export function choiceLabel(choice: number): string {
  return choice > 0 ? `${Math.round(choice * 100)}%` : '자동';
}

/**
 * 설정의 화면 크기 단추에 적는 글. 자동을 고른 동안에는 자동이 지금 몇 배로 맞췄는지 함께 적는다.
 * 다른 것을 고르면 자동의 배율은 쓰이지 않으니 '자동'만 남긴다
 */
export function scaleButtonLabel(choice: number, chosen: number, scale: number): string {
  if (choice === 0 && chosen === 0) return `자동 ${Math.round(scale * 100)}%`;
  return choiceLabel(choice);
}
