import './ui/style.css';
import { TICK } from './core/balance';
import * as G from './core/game';
import { Stage } from './stage/stage';
import { createUi } from './ui/ui';

/** 탭을 떠나 있던 시간은 이만큼까지만 따라잡는다(초). 폐관 수련은 아직 만들지 않았다 */
const CATCH_UP_LIMIT = 3600;

const params = new URLSearchParams(window.location.search);
/** 밸런스를 볼 때 쓰는 배속. 주소 뒤에 ?speed=10처럼 붙인다 */
const speed = Math.max(0.1, Math.min(200, Number(params.get('speed')) || 1));

let state = G.createState();

const root = document.getElementById('app');
if (!root) throw new Error('#app이 없다');

// 무대는 화면 틀이 만들어진 뒤에 생기므로 이름만 먼저 잡아 둔다
let stage: Stage | null = null;

const ui = createUi(
  root,
  () => state,
  () => {
    state = G.createState();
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

// 개발자 도구에서 상태를 들여다볼 수 있게 한다
Object.assign(window, { murim: { get state() { return state; }, G } });
