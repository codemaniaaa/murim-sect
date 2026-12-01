/** 화면과 무대가 함께 맞추는 연출의 시간 */
import { storageKey } from './storage-key';

/** 돌파할 때 기운이 모이는 시간(밀리초). 이 시간이 지나면 터지고, 그때 경지의 이름이 찍힌다 */
export const BREAK_GATHER_MS = 650;

/** 천겁의 번개 아홉 줄기가 다 떨어지는 시간(밀리초). 마지막 줄기에 맞춰 기운이 터지고 이름이 찍힌다 */
export const KALPA_MS = 1700;

const CALM_KEY = storageKey('calm');

function readCalm(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(CALM_KEY) === '1';
  } catch {
    return false;
  }
}

/** 설정에서 연출을 줄이기로 골랐는가 */
let calmChosen = readCalm();

/** 기기의 설정을 묻는 창구. 그릴 때마다 묻기 때문에 한 번만 만들어 둔다 */
const deviceMotion = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;

/** 기기가 움직임을 줄이도록 설정돼 있는가 */
export function deviceCalm(): boolean {
  return !!deviceMotion?.matches;
}

/** 설정에서 연출을 줄이기로 골랐는가. 기기의 설정과는 따로 적는다 */
export function calmChoice(): boolean {
  return calmChosen;
}

/** 연출을 줄일지 고른다. 스타일도 같이 따라오게 뿌리에 표시를 단다 */
export function setCalmChoice(on: boolean): void {
  calmChosen = on;
  try {
    window.localStorage.setItem(CALM_KEY, on ? '1' : '0');
  } catch {
    // 저장소를 쓸 수 없으면 이번에만 적용된다
  }
  applyCalm();
}

/** 뿌리에 표시를 단다. 스타일의 움직임이 이 표시를 보고 멈춘다 */
export function applyCalm(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('calm', calmChosen);
}

/** 연출을 줄여야 하는가. 기기가 그렇게 설정돼 있거나 설정에서 골랐으면 흔들림과 번쩍임을 뺀다 */
export function prefersCalm(): boolean {
  return calmChosen || deviceCalm();
}
