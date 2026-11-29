import '@fontsource/gowun-dodum/400.css';
import '@fontsource/song-myung/400.css';
import '@fontsource/east-sea-dokdo/400.css';
import './ui/style.css';
import { TICK } from './core/balance';
import * as G from './core/game';
import { deserialize, savedAtOf, serialize } from './core/save';
import { Stage } from './stage/stage';
import { createUi } from './ui/ui';

/** 자리를 비운 시간이 이보다 길면(초) 폐관 수련으로 셈하고 돌아왔을 때 알린다 */
const SECLUSION_MIN = 60;

const params = new URLSearchParams(window.location.search);
/** 밸런스를 볼 때 쓰는 배속. 주소 뒤에 ?speed=10처럼 붙인다 */
const speed = Math.max(0.1, Math.min(200, Number(params.get('speed')) || 1));

/** 임시 저장이 들어가는 자리. 정식 저장(IndexedDB, 내보내기)은 MVP에서 만든다 */
const SAVE_KEY = 'murim-sect-save';
const SAVE_EVERY = 10_000;

/** 저장을 읽는다. 저장한 때의 시각도 함께 돌려준다 */
function loadState(): { state: G.GameState; savedAt: number | null } {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    const loaded = deserialize(text);
    if (loaded) return { state: loaded, savedAt: savedAtOf(text) };
  } catch {
    // 저장소를 읽을 수 없으면 처음부터 시작한다
  }
  return { state: G.createState(), savedAt: null };
}

function saveState(): void {
  try {
    window.localStorage.setItem(SAVE_KEY, serialize(state, Date.now()));
  } catch {
    // 저장소를 쓸 수 없는 환경이면 저장 없이 돈다
  }
}

const loaded = loadState();
let state = loaded.state;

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
  () => stage?.pulse(performance.now()),
);
stage = new Stage(ui.canvas);

/**
 * 폐관 수련. 자리를 비운 시간을 한꺼번에 진행하고 무엇이 쌓였는지 알린다.
 * 그동안의 사건 가운데 새로 열린 것과 해독을 마친 비급만 화면에 전한다.
 */
function seclude(seconds: number): void {
  const kept: G.GameEvent[] = [];
  const report = G.seclude(state, seconds, (e) => {
    if (e.type === 'unlock' || e.type === 'manual' || e.type === 'relic' || e.type === 'conquest' || e.type === 'tierUnlock') kept.push(e);
  });
  ui.onEvents(kept);
  ui.onSeclusion(report);
  saveState();
}

// 저장한 뒤로 지난 시간은 폐관 수련이 된다
if (loaded.savedAt !== null) {
  const away = (Date.now() - loaded.savedAt) / 1000;
  if (away >= SECLUSION_MIN) seclude(away);
}

// 탭이 가려져 있던 시간도 재려고 벽시계를 쓴다
let last = Date.now();
let carry = 0;

function frame(now: number): void {
  const wall = Date.now();
  const elapsed = Math.max(0, (wall - last) / 1000);
  last = wall;

  const events: G.GameEvent[] = [];
  if (elapsed >= SECLUSION_MIN) {
    seclude(elapsed);
  } else {
    carry += elapsed * speed;
    const ticks = Math.floor(carry / TICK);
    carry -= ticks * TICK;
    for (let i = 0; i < ticks; i++) events.push(...G.tick(state));
  }

  ui.onEvents(events);
  stage?.onEvents(events, now);
  ui.update();
  stage?.draw(state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.setInterval(saveState, SAVE_EVERY);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveState();
});
window.addEventListener('pagehide', saveState);

// 개발자 도구에서 상태를 들여다볼 수 있게 한다
// seclude(초)를 부르면 그만큼 자리를 비운 것으로 셈한다
Object.assign(window, { murim: { get state() { return state; }, G, seclude } });
