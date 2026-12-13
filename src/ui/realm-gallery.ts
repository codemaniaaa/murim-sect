import * as B from '../core/balance';
import * as G from '../core/game';
import { riseHistory } from './illustrations';
import { whenText } from './record';
import type { ElementById } from './scene-window';

export const realmGallery = `
  <section class="rise-gallery" data-id="rise-gallery" aria-label="돌파의 기록" hidden>
    <div class="rise-picture">
      <img data-id="rise-art" alt="" />
      <div class="rise-caption" aria-live="polite" aria-atomic="true">
        <small data-id="rise-time"></small>
        <strong data-id="rise-name"></strong>
        <span data-id="rise-outfit"></span>
      </div>
    </div>
    <div class="rise-pages">
      <button type="button" data-id="rise-prev" aria-label="이전 경지">‹ 이전</button>
      <span>돌파의 기록 <b data-id="rise-count"></b></span>
      <button type="button" data-id="rise-next" aria-label="다음 경지">다음 ›</button>
    </div>
  </section>`;

/** 이미 오른 경지 중 선택한 한 장만 읽는다. 기록을 보는 동안 자동 돌파를 해도 책장을 넘기지 않는다. */
export function createRealmGallery(
  $: ElementById,
  getState: () => G.GameState,
  show: (stage: number) => string,
  turnPage: () => void,
) {
  const panel = $('rise-gallery');
  const prev = $<HTMLButtonElement>('rise-prev');
  const next = $<HTMLButtonElement>('rise-next');
  let stages: number[] = [];
  let page = -1;
  let peak = -1;

  function render(s: G.GameState) {
    panel.hidden = !stages.length;
    if (panel.hidden) return;
    const stage = stages[page];
    const time = s.annals[`realm-${stage / B.SUBSTAGE_NAMES.length}`];
    $('rise-time').textContent = time === undefined || time < 0 ? '첫 돌파' : `첫 돌파 · ${whenText(time)}`;
    $('rise-name').textContent = G.stageName(stage).split(' ')[0];
    $('rise-outfit').textContent = show(stage);
    $('rise-count').textContent = `${page + 1} / ${stages.length}`;
    prev.disabled = next.disabled = stages.length < 2;
  }

  function turn(delta: number) {
    if (stages.length < 2) return;
    page = (page + delta + stages.length) % stages.length;
    turnPage();
    render(getState());
  }
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  panel.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    turn(e.key === 'ArrowLeft' ? -1 : 1);
  });

  return {
    reset() { peak = page = -1; },
    read(s: G.GameState) {
      if (s.peak === peak) return;
      peak = s.peak;
      stages = riseHistory(peak);
      if (page < 0 || page >= stages.length) page = stages.length - 1;
      render(s);
    },
  };
}
