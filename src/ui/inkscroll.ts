/**
 * 먹으로 그린 굴림. 브라우저의 굴리는 막대 대신 쓴다.
 * 브라우저의 막대는 기기마다 모양이 다르고(윈도우는 회색에 화살표), 생길 때마다 자리를 먹어 책갈피가 꺾였다.
 * 막대는 숨기고 셋을 얹는다.
 * - 가는 먹 막대: 굴리거나 마우스를 올린 동안에만 잠깐 뜬다
 * - 흐림: 위나 아래에 더 있으면 그쪽 끝을 종이가 서서히 덮는다
 * - 먹 동그라미 꺾쇠(고를 때만): 아래에 더 있으면 뜨고, 누르면 한 화면만큼 내린다
 */
import { prefersCalm } from '../timing';

/** 막대가 차지하는 자리. 굴리는 칸의 위에서부터 잰다(픽셀) */
export interface Thumb {
  top: number;
  height: number;
}

/** 막대의 가장 짧은 길이(픽셀). 내용이 아주 길어도 잡히는 만큼은 남긴다 */
const THUMB_MIN = 28;

/**
 * 막대의 자리. 굴릴 것이 없으면 null이다.
 * inset은 막대가 다니지 않는 위아래의 여백이다. 서랍은 위에 책갈피 줄이 붙어 있어서 그만큼 비운다
 */
export function thumbOf(scrollTop: number, scrollHeight: number, clientHeight: number, insetTop = 0, insetBottom = 0): Thumb | null {
  const range = scrollHeight - clientHeight;
  if (range <= 1) return null;
  const track = Math.max(0, clientHeight - insetTop - insetBottom);
  const height = Math.min(track, Math.max(THUMB_MIN, (track * clientHeight) / scrollHeight));
  const ratio = Math.min(1, Math.max(0, scrollTop / range));
  return { top: insetTop + (track - height) * ratio, height };
}

/** 위와 아래에 더 있는가. 반올림으로 1픽셀 남는 것은 끝으로 본다 */
export function edgesOf(scrollTop: number, scrollHeight: number, clientHeight: number): { above: boolean; below: boolean } {
  return { above: scrollTop > 1, below: scrollTop + clientHeight < scrollHeight - 1 };
}

/** 막대가 떠 있는 시간(밀리초). 굴리기를 멈추면 이만큼 뒤에 사라진다 */
const THUMB_LINGER = 900;

export interface InkScroll {
  /** 내용이 바뀌었을 때 다시 잰다. 화면을 그릴 때마다 불러도 된다. 잦으면 알아서 건너뛴다. now면 건너뛰지 않는다(책갈피를 넘긴 때처럼) */
  refresh(now?: boolean): void;
}

/**
 * 굴리는 칸(scroller)에 먹 굴림을 붙인다. 얹는 것들은 host에 붙는다. host는 scroller를 감싸고 굴리지 않는 칸이어야 한다.
 * top은 막대와 위쪽 흐림이 시작하는 자리다(서랍의 책갈피 줄 높이 같은)
 */
export function attachInkScroll(scroller: HTMLElement, host: HTMLElement, options: { more?: boolean; top?: () => number } = {}): InkScroll {
  scroller.classList.add('ink-scroll');
  host.classList.add('ink-host');
  const make = (className: string, tag = 'div'): HTMLElement => {
    const node = document.createElement(tag);
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    host.append(node);
    return node;
  };
  const thumb = make('ink-thumb');
  const fadeTop = make('ink-fade ink-fade-top');
  const fadeBottom = make('ink-fade ink-fade-bottom');
  let more: HTMLButtonElement | null = null;
  if (options.more) {
    more = document.createElement('button');
    more.className = 'ink-more';
    more.setAttribute('aria-label', '아래로 더 본다');
    more.innerHTML = `<svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"><path d="M2 2.5 8 8 14 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    host.append(more);
    more.addEventListener('click', () => {
      scroller.scrollBy({ top: scroller.clientHeight * 0.8, behavior: prefersCalm() ? 'auto' : 'smooth' });
    });
  }

  let hideAt = 0;
  let lastMeasure = 0;
  let wasBelow = false;
  let drawn = '';

  const place = () => {
    const insetTop = options.top?.() ?? 0;
    const { scrollTop, scrollHeight, clientHeight, offsetTop, offsetLeft, offsetWidth } = scroller;
    const t = thumbOf(scrollTop, scrollHeight, clientHeight, insetTop + 4, 4);
    const { above, below } = edgesOf(scrollTop, scrollHeight, clientHeight);
    const key = `${scrollTop}|${scrollHeight}|${clientHeight}|${offsetTop}|${offsetLeft}|${offsetWidth}|${host.clientWidth}|${insetTop}`;
    if (key !== drawn) {
      drawn = key;
      // 굴리는 칸의 자리에 맞춰 얹는다. 칸의 테두리 안쪽에 그린다.
      // 흐림의 너비를 고정 픽셀로 적으면 창이 좁아진 직후 다음 측정(250ms)까지 바깥으로 삐져나가 모바일 뷰포트가 줄어들었다 튀므로 right로 맞춘다
      const right = Math.max(0, host.clientWidth - offsetLeft - offsetWidth);
      thumb.style.right = `${right + 3}px`;
      thumb.style.top = t ? `${offsetTop + t.top}px` : '0';
      thumb.style.height = t ? `${t.height}px` : '0';
      for (const fade of [fadeTop, fadeBottom]) {
        fade.style.left = `${offsetLeft + 2}px`;
        fade.style.right = `${right + 2}px`;
      }
      fadeTop.style.top = `${offsetTop + insetTop}px`;
      fadeBottom.style.top = `${offsetTop + clientHeight - fadeBottom.offsetHeight}px`;
      if (more) {
        more.style.left = `${offsetLeft + offsetWidth / 2}px`;
        more.style.top = `${offsetTop + clientHeight}px`;
      }
    }
    thumb.hidden = !t;
    fadeTop.classList.toggle('on', above);
    fadeBottom.classList.toggle('on', below);
    if (more) {
      more.classList.toggle('on', below);
      // 처음 나타날 때만 한 번 오르내린다. 계속 움직이면 눈을 끈다
      if (below && !wasBelow) {
        more.classList.remove('nudge');
        void more.offsetWidth;
        more.classList.add('nudge');
      }
      more.tabIndex = below ? 0 : -1;
    }
    wasBelow = below;
  };

  const wake = () => {
    hideAt = performance.now() + THUMB_LINGER;
    thumb.classList.add('on');
    window.setTimeout(() => {
      if (performance.now() >= hideAt) thumb.classList.remove('on');
    }, THUMB_LINGER + 20);
  };

  scroller.addEventListener('scroll', () => {
    place();
    wake();
  }, { passive: true });
  scroller.addEventListener('pointerenter', () => {
    place();
    wake();
  });
  scroller.addEventListener('pointermove', wake, { passive: true });
  window.addEventListener('resize', () => {
    lastMeasure = performance.now();
    place();
  }, { passive: true });

  return {
    refresh(force = false) {
      // 화면을 그릴 때마다 부르면 매번 높이를 재느라 느려진다. 0.25초에 한 번만 잰다
      const now = performance.now();
      if (!force && now - lastMeasure < 250) return;
      lastMeasure = now;
      place();
    },
  };
}
