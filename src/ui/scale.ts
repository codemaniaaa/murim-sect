/**
 * 화면 크기. 창이 클수록 화면 전체를 키워서 큰 모니터에서도 작아 보이지 않게 한다.
 * 스타일의 길이가 모두 rem이라서 뿌리의 글자 크기 하나만 바꾸면 된다.
 * 자동일 때는 화면 한 장이 창에 다 들어오는 가장 큰 크기를 고른다. 직접 고를 수도 있다.
 * 화면 한 장의 높이는 정해 둔 값이 바탕이고, 진행이 깊어져 왼쪽 단에 줄이 늘면 그 실제 높이를 쓴다.
 */

/** 화면 한 장이 차지하는 크기(배율 1일 때의 픽셀). 이 크기가 창에 들어오게 맞춘다 */
const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 910;
/** 자동으로 키우는 한도 */
const AUTO_MAX = 2.5;
/**
 * 화면이 이만큼(배율 1일 때의 픽셀) 넘게 짧아졌을 때만 다시 키운다. 줄 하나가 없어지는 높이다.
 * 글 한 줄이 접혔다 펴지거나 머리 줄의 재화가 두 줄이 됐다 한 줄이 되는 정도(20~42픽셀)로는 배율이 오락가락하지 않는다.
 */
const GROW_DROP = 56;

/** 고를 수 있는 값. 0은 자동이다 */
export const SCALE_CHOICES = [0, 1, 1.25, 1.5, 1.75, 2];

const STORE_KEY = 'murim-sect-ui-scale';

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
 * 화면 한 장의 실제 높이(배율 1일 때의 픽셀). 머리 줄부터 맨 아래 줄까지, 왼쪽 단을 기준으로 잰다.
 * 오른쪽 단의 책갈피가 길어서 늘어난 만큼은 뺀다. 책갈피를 넘길 때마다 화면 크기가 바뀌면 안 된다.
 */
export function neededHeight(frame: HTMLElement): number {
  const layout = frame.querySelector<HTMLElement>('.layout');
  const left = frame.querySelector<HTMLElement>('.left');
  if (!layout || !left) return DESIGN_HEIGHT;
  const stretched = Math.max(0, layout.offsetHeight - left.offsetHeight);
  return (frame.offsetHeight - stretched) / currentScale();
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
  let scale = choice;
  if (choice <= 0) {
    const needed = frame ? neededHeight(frame) : DESIGN_HEIGHT;
    const target = autoScale(window.innerWidth, window.innerHeight, needed);
    scale = currentScale();
    if (shouldResettle(scale, target, needed, settledHeight, resized)) {
      scale = target;
      settledHeight = needed;
    } else {
      // 배율을 바꾸지 않고 지나간 가장 긴 높이를 기억해 둔다. 조금씩 길어졌다가 한꺼번에 짧아진 것도 알아본다
      settledHeight = Math.max(settledHeight, needed);
    }
  }
  document.documentElement.style.setProperty('--ui-scale', String(scale));
  return scale;
}

export function choiceLabel(choice: number): string {
  return choice > 0 ? `${Math.round(choice * 100)}%` : '자동';
}
