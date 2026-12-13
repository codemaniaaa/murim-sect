import * as B from '../core/balance';
import * as G from '../core/game';
import { drawGrotto, grottoView, collected, oldTreasure, treasureFile, treasuryFile, type Discovery } from '../stage/grotto';
import { prefersCalm } from '../timing';
import { caveView } from './expedition';
import { caveDestination } from './sect-journey';
import { sceneWindow, type ElementById } from './scene-window';

const labels = [...B.RELICS.map(relic => relic.name), '영천수'];

export const grottoLandscape = `
  <div class="grotto-head">
    <b data-id="cave-depth"></b><span data-id="cave-status"></span>
    <button data-id="grotto-toggle" aria-expanded="false" aria-haspopup="dialog">탐험 확대</button>
  </div>
  <div class="grotto-scene">
    <canvas data-id="grotto-canvas" aria-hidden="true"><img data-id="cave-art" alt="" /></canvas>
    <div class="grotto-caption"><span data-id="grotto-caption"></span><strong data-id="cave-landmark"></strong></div>
    <span class="grotto-progress" data-id="grotto-progress" aria-hidden="true" hidden></span>
  </div>
  <div class="grotto-report" data-id="grotto-report" hidden>
    <div role="status" aria-atomic="true"><b data-id="grotto-name"></b><span data-id="grotto-effect"></span></div>
    <button data-id="grotto-back">탐험 보기</button>
  </div>
  <div class="cave-route" aria-hidden="true">
    ${labels.map((_, i) => `<i data-id="cave-step-${i}">${i === B.RELICS.length ? '泉' : i + 1}</i>`).join('')}
  </div>`;

export const grottoGallery = `
  <div class="grotto-gallery" data-id="grotto-gallery" hidden>
    <div><b>비고</b><span>모은 보물을 누르면 발견 장면을 다시 봅니다</span></div>
    <div class="grotto-slots">
      ${labels.map((_, i) => `
        <button data-id="grotto-slot-${i}" disabled aria-pressed="false">
          <img data-id="grotto-icon-${i}" alt="" hidden />
          <span data-id="grotto-label-${i}"></span>
        </button>`).join('')}
    </div>
  </div>`;

type DrawArt = (id: string, file: string, fallback?: string) => void;

export function createGrotto(host: HTMLElement, $: ElementById, getState: () => G.GameState, illustrate: DrawArt,
  effect: (state: G.GameState, depth: number) => string) {
  let discovery: Discovery | null = null;
  const section = $('grotto');
  const canvas = $<HTMLCanvasElement>('grotto-canvas');
  const land = $<HTMLImageElement>('cave-art');
  const dialog = sceneWindow(host, $, 'grotto', open => {
    if (!open && discovery?.replay) discovery = null;
    update(getState());
  });
  function write(id: string, text: string) {
    const node = $(id);
    if (node.textContent !== text) node.textContent = text;
  }

  function update(s: G.GameState): void {
    const now = performance.now();
    const calm = prefersCalm();
    const view = grottoView(s, discovery, now, calm);
    const replay = view.phase === 'replay';
    const showing = replay || view.phase === 'found';
    if (!showing) discovery = null;
    if (section.dataset.phase !== view.phase) section.dataset.phase = view.phase;
    const current = caveView(s);
    write('cave-depth', showing ? `${s.exploring ? '진행 중' : '다음'} · ${caveDestination(s)}` : caveDestination(s));
    write('cave-status', current.status);
    illustrate('cave-art', replay ? treasuryFile : view.floor.file, view.floor.fallback);
    const place = view.spring ? '심층' : `${view.depth + 1}층`;
    write('grotto-caption', replay ? `비고 · ${place} 다시 보기` : showing ? `${place} · ${view.spring ? '수확' : '유물 발견'}`
      : s.exploring ? `탐험 ${view.percent}%` : '탐험지');
    write('cave-landmark', showing ? labels[view.depth] : current.name);
    $('grotto-progress').hidden = !s.exploring || showing;
    $('grotto-progress').style.setProperty('--walk', `${view.percent}%`);
    $('grotto-report').hidden = !showing;
    if (showing) {
      write('grotto-name', `${replay ? '다시 보기' : '획득'} · ${labels[view.depth]}`);
      write('grotto-effect', effect(s, view.depth));
    }

    $('grotto-gallery').hidden = !dialog.expanded();
    labels.forEach((label, i) => {
      const step = $(`cave-step-${i}`);
      step.classList.toggle('reached', i < s.relics);
      step.classList.toggle('current', i === s.relics);
      const owned = collected(s, i);
      const tile = $<HTMLButtonElement>(`vault-show-${i}`);
      if (tile.disabled === owned) tile.disabled = !owned;
      const fallback = oldTreasure(i) + '.webp';
      illustrate(`vault-icon-${i}`, owned || i === s.relics ? treasureFile(i) : fallback, fallback);
      if (!dialog.expanded()) return;
      const slot = $<HTMLButtonElement>(`grotto-slot-${i}`);
      const pressed = String(replay && i === view.depth);
      if (slot.ariaPressed !== pressed) slot.ariaPressed = pressed;
      if (slot.disabled === owned) slot.disabled = !owned;
      const depth = i === B.RELICS.length ? '심층' : `${i + 1}층`;
      write(`grotto-label-${i}`, owned ? label : depth);
      const icon = $(`grotto-icon-${i}`);
      icon.hidden = !owned;
      if (owned) illustrate(`grotto-icon-${i}`, treasureFile(i), oldTreasure(i) + '.webp');
    });
    if (!document.hidden && !host.inert) drawGrotto(canvas, land, view, now, calm);
  }

  function follow(): void {
    discovery = null;
    update(getState());
  }
  $('grotto-back').addEventListener('click', () => {
    follow();
    $('grotto-toggle').focus({ preventScroll: true });
  });
  labels.forEach((_, depth) => {
    for (const prefix of ['vault-show', 'grotto-slot']) {
      const trigger = $(`${prefix}-${depth}`);
      trigger.addEventListener('click', () => {
        if (!collected(getState(), depth)) return;
        discovery = { depth, at: performance.now(), replay: true };
        if (!dialog.expanded()) dialog.open(trigger);
        else {
          update(getState());
          const panel = $('grotto-window');
          if (panel.scrollTop > 0) {
            panel.scrollTop = 0;
            $('grotto-toggle').focus({ preventScroll: true });
          }
        }
      });
    }
  });
  return {
    update, follow,
    expanded: dialog.expanded,
    keydown: dialog.keydown,
    close: dialog.close,
    reset() {
      discovery = null;
      dialog.close();
    },
    event(e: G.GameEvent, at: number) {
      if (e.type === 'relic') discovery = { depth: e.relic, at, replay: false };
      if (e.type === 'spring' && !discovery?.replay) discovery = { depth: B.RELICS.length, at, replay: false };
    },
  };
}
