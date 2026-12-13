import type { GameState } from '../core/game';
import type { TitleTier } from '../core/achievements';
import { cycleTab } from './modal-focus';
import type { ElementById } from './scene-window';
import { folioAsset, medal, pages, type Page } from './folio';
import { prefersCalm } from '../timing';
import { animateFolio, paintAfterword } from './afterword-motion';
import { paintSectLife } from './sect-life-motion';
import { paintFestival } from './festival-motion';

export const folioTemplate = `
  <div class="folio-receipt" data-id="folio-receipt" role="status" aria-atomic="true"></div>
  <div class="folio-viewer" data-id="folio-viewer" role="dialog" aria-modal="true" aria-label="화첩 감상" hidden>
    <div class="folio-mount">
      <div class="folio-top">
        <span data-id="folio-number"></span>
        <button data-id="folio-close" aria-label="감상 닫기">닫기</button>
      </div>
      <div class="folio-picture" data-id="folio-picture"></div>
      <div class="folio-foot">
        <button data-id="folio-prev" aria-label="이전 그림">‹</button>
        <div aria-live="polite" aria-atomic="true">
          <strong data-id="folio-title"></strong>
          <p data-id="folio-detail"></p>
        </div>
        <button data-id="folio-next" aria-label="다음 그림">›</button>
      </div>
    </div>
  </div>`;

export function createFolio($: ElementById, getState: () => GameState, turn: () => void,
  setAfterword: (print: number | null) => void) {
  const panel = $('annals-panel');
  const sheet = $('annals-sheet');
  const viewer = $('folio-viewer');
  const picture = $('folio-picture');
  const status = $('folio-receipt');
  let timer: number | undefined;
  let album: Page[] = [];
  let index = 0;
  let origin = '';
  let scroll = 0;
  let ready: Page | undefined;
  let stop: (() => void) | undefined;

  // 큰 그림이나 대체 그림을 다 받은 다음에만 그린다. 감상 도중 기기 설정이 바뀔 수도 있다.
  function syncMotion() {
    if (ready === undefined || document.hidden || prefersCalm()) {
      stop?.();
      stop = undefined;
    } else if (!stop) {
      if (ready.life) stop = animateFolio(picture, ready.life.scene, ready.life.festival ? paintFestival : paintSectLife);
      else if (ready.afterword) stop = animateFolio(picture, ready.afterword, paintAfterword);
    }
  }
  document.addEventListener('visibilitychange', syncMotion);

  function clearNotice() {
    window.clearTimeout(timer);
    status.replaceChildren();
  }
  function notice(label: string, seal: string, tier: TitleTier) {
    clearNotice();
    status.innerHTML = `<div>${medal(seal, tier)}<strong></strong></div>`;
    status.querySelector('strong')!.textContent = label;
    timer = window.setTimeout(clearNotice, 2500);
  }

  function show(offset: number) {
    index = (index + offset + album.length) % album.length;
    const page = album[index];
    ready = undefined;
    syncMotion();
    setAfterword(page.life?.sound ?? page.afterword ?? null);
    $('folio-number').textContent = `${page.group}　${index + 1} / ${album.length}`;
    $('folio-title').textContent = page.title;
    $('folio-detail').textContent = page.detail;
    $('folio-prev').hidden = $('folio-next').hidden = album.length < 2;
    const image = new Image();
    image.alt = page.title;
    image.draggable = false;
    // 옛 소품 원화는 120px 남짓이라 큰 화면 가득 늘리면 윤곽이 뭉개진다.
    if (!page.wide) image.onload = () => { image.style.maxHeight = `${Math.round(image.naturalHeight * 1.6)}px`; };
    if (page.afterword || page.life) image.onload = () => {
      if (image.parentNode !== picture) return;
      ready = page;
      syncMotion();
    };
    let triedSmall = page.art === page.fallback;
    image.onerror = () => {
      if (image.parentNode !== picture) return;
      if (triedSmall) {
        setAfterword(null);
        picture.textContent = '그림을 불러올 수 없습니다.';
        return;
      }
      triedSmall = true;
      image.src = folioAsset(page.fallback);
    };
    picture.classList.toggle('wide', page.wide);
    picture.classList.toggle('print', page.id.startsWith('painting-'));
    picture.classList.toggle('illustrated', !!(page.afterword || page.life));
    picture.replaceChildren(image);
    image.src = folioAsset(page.art);
    turn();
  }

  function open(id: string) {
    if (!viewer.hidden) return;
    const available = pages(getState(), id);
    const start = available.findIndex(p => p.id === id);
    if (start < 0) return;
    album = available;
    index = start;
    origin = id;
    clearNotice();
    scroll = panel.scrollTop;
    panel.scrollTop = 0;
    panel.classList.add('viewing');
    sheet.inert = true;
    viewer.hidden = false;
    viewer.scrollTop = 0;
    show(0);
    $('folio-close').focus({ preventScroll: true });
  }

  function close() {
    clearNotice();
    if (viewer.hidden) return;
    ready = undefined;
    syncMotion();
    setAfterword(null);
    viewer.hidden = true;
    sheet.inert = false;
    panel.classList.remove('viewing');
    panel.scrollTop = scroll;
    picture.replaceChildren();
    album = [];
    const back = sheet.querySelector<HTMLElement>(`[data-folio-view="${origin}"]`);
    (back ?? $('annals-close')).focus({ preventScroll: true });
  }

  $('folio-close').addEventListener('click', close);
  $('folio-next').addEventListener('click', () => show(1));
  $('folio-prev').addEventListener('click', () => show(-1));
  viewer.addEventListener('click', e => {
    if (e.target === viewer) close();
  });
  let start: { x: number; y: number } | null = null;
  picture.addEventListener('touchstart', e => {
    const t = e.touches[0];
    start = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  picture.addEventListener('touchend', e => {
    if (!start || viewer.hidden || album.length < 2) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    if (Math.abs(dx) > Math.max(44, Math.abs(t.clientY - start.y) * 1.5)) show(dx < 0 ? 1 : -1);
    start = null;
  });

  function keydown(e: KeyboardEvent) {
    if (viewer.hidden || panel.hidden) return false;
    cycleTab(e, viewer);
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (album.length > 1) show(e.key === 'ArrowLeft' ? -1 : 1);
    } else return true;
    e.preventDefault();
    return true;
  }
  return { open, close, keydown, notice, clearNotice, syncMotion };
}
