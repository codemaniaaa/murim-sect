import * as G from '../core/game';
import { drawProsperity, newPanorama, panoramaAt, panoramas, type Panorama } from '../stage/prosperity';
import { prefersCalm } from '../timing';
import { festivals } from '../stage/festival';
import { animateFolio } from './afterword-motion';
import { paintFestival } from './festival-motion';
import type { ElementById } from './scene-window';

function painting(id: string) {
  return `
    <div class="prospect">
      <div class="prospect-art">
        <img data-id="${id}-art" alt="" />
        <canvas data-id="${id}-wind" aria-hidden="true"></canvas>
        ${id === 'prosperity' ? '<div class="festival-night" data-id="festival-night" hidden></div>' : ''}
      </div>
      <div class="prospect-caption" aria-live="polite" aria-atomic="true">
        <small data-id="${id}-label">문파의 번영</small>
        <strong data-id="${id}-title"></strong>
        <span data-id="${id}-line"></span>
      </div>
    </div>`;
}

export const prosperityStage = `<div data-id="prosperity" class="prosperity" hidden>${painting('prosperity')}</div>`;
export const prosperityGallery = `
  <section class="prosperity-gallery" data-id="prosperity-gallery" aria-label="문파의 번영" hidden>
    ${painting('panorama')}
    <div class="prosperity-pages" role="group" aria-label="문파의 성장 단계">
      ${panoramas.map(p => `<button type="button" data-id="panorama-${p.at}" hidden>${p.name}</button>`).join('')}
    </div>
  </section>`;

export function createProsperity($: ElementById, getState: () => G.GameState,
  illustrate: (id: string, file: string, fallback: string) => void, turnPage: () => void) {
  const stage = $('prosperity');
  const night = $('festival-night');
  let preview: { festival: typeof festivals[number]; image: HTMLImageElement } | undefined;
  let stopNight: (() => void) | undefined;
  const gallery = $('prosperity-gallery');
  const link = $<HTMLButtonElement>('prosperity-read');
  const pages = panoramas.map(scene => $<HTMLButtonElement>(`panorama-${scene.at}`));
  let known = G.totalDisciples(getState());
  let expires = 0;
  let end = 0;
  let selected: Panorama | undefined;
  let latest: Panorama | undefined;

  // 원화는 정지 상태로 두고 그 위의 투명한 층만 그린다. 연대기를 벗어나면 그리기도 멈춘다.
  function picture(id: string) {
    const image = $<HTMLImageElement>(id + '-art');
    const wind = $<HTMLCanvasElement>(id + '-wind');
    let scene: Panorama;
    let visible = false;
    let request = 0;
    let last = -Infinity;
    function paint(now: number) {
      request = 0;
      if (!visible || !scene || prefersCalm() || image.classList.contains('art-fallback') ||
        (id === 'prosperity' && !night.hidden)) return;
      if (now - last >= 1000 / 24 && image.complete && image.naturalWidth) {
        drawProsperity(wind, scene, now);
        last = now;
      }
      request = requestAnimationFrame(paint);
    }
    function refresh() {
      if (visible && !request) paint(performance.now());
    }
    if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    }).observe(wind);
    return {
      image, refresh,
      show(next: Panorama) {
        scene = next;
        last = -Infinity;
        const ctx = wind.getContext('2d');
        ctx?.resetTransform();
        ctx?.clearRect(0, 0, wind.width, wind.height);
        $(id + '-label').textContent = '문파의 번영';
        $(id + '-title').textContent = scene.name;
        $(id + '-line').textContent = scene.line;
        image.alt = scene.alt;
        illustrate(id + '-art', `prosperity-${scene.at}.webp`, 'chapter-sect.webp');
        refresh();
      },
    };
  }
  const live = picture('prosperity');
  const record = picture('panorama');

  function select(scene: Panorama) {
    selected = scene;
    record.show(scene);
    pages.forEach((btn, i) => btn.setAttribute('aria-pressed', String(scene === panoramas[i])));
  }
  pages.forEach((btn, i) => btn.addEventListener('click', () => {
    if (btn.hidden || selected === panoramas[i]) return;
    turnPage();
    select(panoramas[i]);
  }));

  function stop() {
    expires = 0;
    stage.hidden = true;
    stopNight?.();
    stopNight = undefined;
    preview = undefined;
    night.hidden = true;
    night.replaceChildren();
  }

  return {
    reset() {
      known = G.totalDisciples(getState());
      stop();
      latest = selected = undefined;
      gallery.hidden = true;
    },
    events(events: G.GameEvent[], now: number) {
      if (events.some(e => e.type === 'rebirth' || e.type === 'ascend' || e.type === 'tribulation')) return stop();
      const scene = newPanorama(events, known);
      if (!scene) return;
      stop();
      known = scene.at;
      expires = now + 15000;
      live.show(scene);
      const festival = festivals.find(f => f.at === scene.at);
      if (festival && !prefersCalm()) {
        const image = new Image();
        image.alt = festival.name;
        image.src = `${import.meta.env.BASE_URL}assets/festival-${festival.scene}.webp`;
        preview = { image, festival };
      }
    },
    update(now: number, blocked: boolean): boolean {
      if (!expires) return false;
      if (now >= expires || document.hidden || (!stage.hidden && (blocked || now >= end))) stop();
      else if (stage.hidden && !blocked && live.image.complete && live.image.naturalWidth) {
        stage.hidden = false;
        end = now + 4000;
      } else if (!stage.hidden && preview && end - now <= 2300) {
        // 기존 네 초 안에서만 밤으로 넘어간다. 늦게 받은 그림을 끝에 잠깐 번쩍이지 않는다.
        const { image, festival } = preview;
        preview = undefined;
        if (!prefersCalm() && end - now > 1600 && image.complete && image.naturalWidth) {
          night.append(image);
          night.hidden = false;
          $('prosperity-label').textContent = '문파의 하루';
          $('prosperity-title').textContent = festival.name;
          $('prosperity-line').textContent = festival.line;
          stopNight = animateFolio(night, festival.scene, paintFestival);
        }
      } else if (stopNight && prefersCalm()) {
        stopNight();
        stopNight = undefined;
      }
      return !stage.hidden;
    },
    link(count: number) {
      const scene = panoramaAt(count);
      link.hidden = !scene;
      if (!scene) return;
      const next = panoramas.find(p => p.at > count);
      const text = next ? `${next.at}명까지 ${next.at - count}명 남음` : '오백 문도 다시 보기';
      if ($('prosperity-next').textContent !== text) $('prosperity-next').textContent = text;
    },
    close() { latest = selected = undefined; },
    read(s: G.GameState) {
      const scene = panoramaAt(G.totalDisciples(s));
      if (!scene) {
        if (!gallery.hidden) gallery.hidden = true;
        latest = selected = undefined;
        return;
      }
      if (latest !== scene) {
        gallery.hidden = false;
        latest = scene;
        pages.forEach((button, i) => { button.hidden = panoramas[i].at > scene.at; });
        // 분신이 새 제자를 들여도 읽고 있던 폭은 그대로 둔다.
        if (!selected || selected.at > scene.at) select(scene);
      }
      record.refresh();
    },
    focus() {
      if (!selected) return;
      pages[panoramas.indexOf(selected)].focus({ preventScroll: true });
      gallery.scrollIntoView({ block: 'center', behavior: 'instant' });
    },
  };
}
