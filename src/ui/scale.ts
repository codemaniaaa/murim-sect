/**
 * 화면 크기. 창이 클수록 화면 전체를 키워서 큰 모니터에서도 작아 보이지 않게 한다.
 * 스타일의 길이가 모두 rem이라서 뿌리의 글자 크기 하나만 바꾸면 된다.
 * 자동일 때는 화면 한 장이 창에 다 들어오는 가장 큰 크기를 고른다. 직접 고를 수도 있다.
 */

/** 화면 한 장이 차지하는 크기(배율 1일 때의 픽셀). 이 크기가 창에 들어오게 맞춘다 */
const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 910;
/** 자동으로 키우는 한도 */
const AUTO_MAX = 2.5;

/** 고를 수 있는 값. 0은 자동이다 */
export const SCALE_CHOICES = [0, 1, 1.25, 1.5, 1.75, 2];

const STORE_KEY = 'murim-sect-ui-scale';

/** 창의 크기에 맞는 배율. 1보다 작아지지는 않는다 */
export function autoScale(width: number, height: number): number {
  const fit = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
  // 5% 단위로 끊어서 창을 조금 움직일 때마다 화면이 흔들리지 않게 한다
  const stepped = Math.floor(fit * 20) / 20;
  return Math.max(1, Math.min(AUTO_MAX, stepped));
}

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

/** 선택에 맞춰 배율을 적용한다. 자동이면 창의 크기를 본다 */
export function applyScale(choice: number): number {
  const scale = choice > 0 ? choice : autoScale(window.innerWidth, window.innerHeight);
  document.documentElement.style.setProperty('--ui-scale', String(scale));
  return scale;
}

export function choiceLabel(choice: number): string {
  return choice > 0 ? `${Math.round(choice * 100)}%` : '자동';
}
