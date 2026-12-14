import './title.css';
import { cycleTab } from './modal-focus';

/** 타이틀 화면에 적을 것. 지금의 진행에서 뽑아 넘겨받는다 */
export interface TitleInfo {
  /** 저장이 없는 첫 시작인가 */
  fresh: boolean;
  /** 공유받은 주소로 시작하기 전에 배속을 확인할 수 있게 한다. */
  speedPrefix: string;
  /** 지금 경지의 이름 */
  stage: string;
  /** 플레이한 시간을 적은 글 */
  played: string;
  /** 자리를 비운 시간을 적은 글. 폐관 수련으로 셈할 만큼 길지 않으면 null */
  away: string | null;
  /** 진행을 불러오거나 지우면 표지도 함께 바꾼다. */
  ascended: boolean;
  art: string;
  tallArt: string;
  /** 판의 번호 */
  version: string;
}

/** 타이틀 화면이 걷히는 시간(밀리초). 스타일의 것보다 조금 길게 잡는다 */
const OPEN_MS = 800;
/** 네트워크가 느려도 조작을 막지 않는다. */
const ART_WAIT_MS = 1500;
const PORTRAIT_MEDIA = '(max-aspect-ratio: 1/1)';

/** 저장을 읽고 나서 본문 그림보다 표지 한 장을 먼저 요청한다. */
export function preloadTitleArt(info: TitleInfo): void {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = matchMedia(PORTRAIT_MEDIA).matches ? info.tallArt : info.art;
  link.fetchPriority = 'high';
  document.head.appendChild(link);
}

/** 진행을 읽는 동안 표지의 네 글자부터 받는다. 글꼴을 못 받으면 기본 글꼴을 쓴다. */
export function loadTitleFont() {
  return document.fonts?.load('1em "East Sea Dokdo"', '무림문파').catch(() => undefined);
}

export interface TitleHandle {
  /** '이어 하기'를 누르면 풀린다. 화면은 걷힌 뒤에 스스로 사라진다 */
  entered: Promise<void>;
  /** 글과 그림을 다시 적는다. 여기서 설정을 열어 진행을 지우거나 불러왔을 때 쓴다 */
  refresh(info: TitleInfo): void;
}

/** 타이틀 화면 위를 천천히 떠오르는 새벽빛 입자들. 결정적 값으로 고르게 흩어 둔다 */
function titleMotesHtml(): string {
  const count = 18;
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = (((i * 37 + 11) % 96) + 2).toFixed(1);
    const y = (54 + ((i * 23 + 7) % 42)).toFixed(1);
    const dur = (9 + (i % 6) * 2.2).toFixed(1);
    const delay = (-((i * 1.9) % 14)).toFixed(1);
    const size = (0.75 + (i % 4) * 0.3).toFixed(2);
    const drift = ((i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.7)).toFixed(1);
    parts.push(`<i style="--x:${x}%;--y:${y}%;--t:${dur}s;--d:${delay}s;--s:${size};--dx:${drift}rem"></i>`);
  }
  return parts.join('');
}

/**
 * 타이틀 화면을 보인다. 누르는 순간에 게임이 돌기 시작해야 해서 걷히는 것을 기다리지 않는다.
 */
export function showTitle(game: HTMLElement, info: TitleInfo, on: { settings(): void; credits(): void }): TitleHandle {
  const screen = document.createElement('div');
  screen.className = 'title';
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-label', '무림 문파');
  screen.innerHTML = `
    <picture>
      <source media="${PORTRAIT_MEDIA}" />
      <img class="title-art" fetchpriority="high" elementtiming="title-art" alt="" />
    </picture>
    <div class="title-mist" aria-hidden="true"><span class="title-mist-a"></span><span class="title-mist-b"></span></div>
    <div class="title-motes" aria-hidden="true">${titleMotesHtml()}</div>
    <div class="title-shade" aria-hidden="true"></div>
    <header class="title-head">
      <h1 class="title-name">무림<span>문파</span><i class="seal title-seal" aria-hidden="true"><span>武林</span></i></h1>
      <p class="title-hanja" aria-hidden="true">武林門派</p>
    </header>
    <div class="title-menu">
      <button class="title-link" data-act="settings">설정</button>
      <button class="title-enter" data-act="enter"><b></b><span></span></button>
      <button class="title-link" data-act="credits">만든 이들</button>
      <p class="title-away"></p>
    </div>
    <div class="title-edition"></div>`;
  const find = <T extends HTMLElement>(selector: string) => screen.querySelector<T>(selector)!;
  const art = find<HTMLImageElement>('.title-art');
  const write = (now: TitleInfo) => {
    screen.dataset.world = now.ascended ? 'immortal' : 'mortal';
    find<HTMLSourceElement>('picture source').srcset = now.tallArt;
    art.src = now.art;
    find('.title-enter b').textContent = now.fresh ? '입문하기' : '이어 하기';
    find('.title-enter span').textContent = now.fresh ? '삼류 초입에서 시작한다' : `${now.stage}\u00a0· ${now.played}`;
    const saveNote = now.away
      ? `이 브라우저에 저장 · 폐관 수련 ${now.away}`
      : '이 브라우저에 자동 저장\u00a0· 설정에서 파일로 보관';
    find('.title-away').textContent = now.speedPrefix + saveNote;
    find('.title-edition').textContent = `${now.version}판`;
  };
  write(info);
  document.body.appendChild(screen);
  game.inert = true;
  screen.addEventListener('keydown', (event) => cycleTab(event, screen));

  // 표지와 붓글씨를 함께 내보인다. 둘 중 하나를 못 받아도 단추는 보인다.
  const ready = () => screen.classList.add('ready');
  const assets = Promise.allSettled([loadTitleFont(), art.decode?.()]);
  void Promise.race([assets, new Promise((done) => window.setTimeout(done, ART_WAIT_MS))]).then(ready);

  const enter = find<HTMLButtonElement>('.title-enter');
  enter.focus({ preventScroll: true });

  const entered = new Promise<void>((resolve) => {
    screen.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'settings') on.settings();
      else if (act === 'credits') on.credits();
      else if (act === 'enter' && !screen.classList.contains('opening')) {
        screen.classList.add('opening');
        screen.inert = true;
        game.inert = false;
        game.tabIndex = -1;
        game.focus({ preventScroll: true });
        window.setTimeout(() => screen.remove(), OPEN_MS);
        resolve();
      }
    });
  });
  return { entered, refresh: write };
}
