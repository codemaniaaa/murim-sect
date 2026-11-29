import './ui/style.css';
import { TICK } from './core/balance';
import * as G from './core/game';
import { deserialize, serialize } from './core/save';
import { Stage } from './stage/stage';
import { createUi } from './ui/ui';

/** 탭을 떠나 있던 시간은 이만큼까지만 따라잡는다(초). 폐관 수련은 아직 만들지 않았다 */
const CATCH_UP_LIMIT = 3600;

const params = new URLSearchParams(window.location.search);
/** 밸런스를 볼 때 쓰는 배속. 주소 뒤에 ?speed=10처럼 붙인다 */
const speed = Math.max(0.1, Math.min(200, Number(params.get('speed')) || 1));

/** 임시 저장이 들어가는 자리. 정식 저장(IndexedDB, 내보내기)은 MVP에서 만든다 */
const SAVE_KEY = 'murim-sect-save';
const SAVE_EVERY = 10_000;

function loadState(): G.GameState {
  try {
    return deserialize(window.localStorage.getItem(SAVE_KEY)) ?? G.createState();
  } catch {
    return G.createState();
  }
}

function saveState(): void {
  try {
    window.localStorage.setItem(SAVE_KEY, serialize(state));
  } catch {
    // 저장소를 쓸 수 없는 환경이면 저장 없이 돈다
  }
}

let state = loadState();

const root = document.getElementById('app');
if (!root) throw new Error('#app이 없다');

// 무대는 화면 틀이 만들어진 뒤에 생기므로 이름만 먼저 잡아 둔다
let stage: Stage | null = null;

const ui = createUi(
  root,
  () => state,
  () => {
    state = G.createState();
    saveState();
  },
  (events) => stage?.onEvents(events, performance.now()),
);
stage = new Stage(ui.canvas);

let last = performance.now();
let carry = 0;

function frame(now: number): void {
  const elapsed = Math.min((now - last) / 1000, CATCH_UP_LIMIT);
  last = now;
  carry += elapsed * speed;
  const ticks = Math.floor(carry / TICK);
  carry -= ticks * TICK;

  const events: G.GameEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...G.tick(state));

  ui.onEvents(events);
  stage?.onEvents(events, now);
  ui.update();
  stage?.draw(state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// 자리를 비운 동안의 성장(폐관 수련)은 아직 없다. 다시 열면 저장한 때의 상태에서 이어진다
window.setInterval(saveState, SAVE_EVERY);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveState();
});
window.addEventListener('pagehide', saveState);

// 개발자 도구에서 상태를 들여다볼 수 있게 한다
Object.assign(window, { murim: { get state() { return state; }, G } });
