import './title.css';

/** 표지에 적을 것. 지금의 진행에서 뽑아 넘겨받는다 */
export interface TitleInfo {
  /** 저장이 없는 첫 시작인가 */
  fresh: boolean;
  /** 지금 경지의 이름 */
  stage: string;
  /** 플레이한 시간을 적은 글 */
  played: string;
  /** 자리를 비운 시간을 적은 글. 폐관 수련으로 셈할 만큼 길지 않으면 null */
  away: string | null;
  /** 둥근 창에 보일 배경 그림의 주소 */
  art: string;
  /** 판의 번호 */
  version: string;
}

/** 표지가 펼쳐지는 시간(밀리초). 스타일의 것과 맞춘다 */
const OPEN_MS = 1000;
/** 글꼴을 기다리는 한도(밀리초). 넘으면 있는 글꼴로 보인다 */
const FONT_WAIT_MS = 1500;

export interface TitleHandle {
  /** '이어 하기'를 누르면 풀린다. 표지는 펼쳐진 뒤에 스스로 사라진다 */
  entered: Promise<void>;
  /** 표지의 글을 다시 적는다. 표지에서 설정을 열어 진행을 지우거나 불러왔을 때 쓴다 */
  refresh(info: TitleInfo): void;
}

/**
 * 표지를 보인다. 누르는 순간에 게임이 돌기 시작해야 해서 펼쳐지는 것을 기다리지 않는다.
 */
export function showTitle(info: TitleInfo, on: { settings(): void; credits(): void }): TitleHandle {
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.setAttribute('role', 'dialog');
  cover.setAttribute('aria-label', '무림 문파');
  cover.innerHTML = `
    <div class="cover-face">
      <div class="cover-binding" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="cover-slip">
        <span class="cover-hanja" aria-hidden="true">武林門派</span>
        <h1 class="cover-name">무림<span>문파</span></h1>
        <span class="seal cover-seal" aria-hidden="true">武林</span>
      </div>
      <div class="cover-window" aria-hidden="true"><div class="cover-art"></div></div>
      <div class="cover-menu">
        <button class="cover-enter" data-act="enter"><b></b><span></span></button>
        <p class="cover-away"></p>
        <div class="cover-links">
          <button data-act="settings">설정</button>
          <button data-act="credits">만든 이들</button>
        </div>
      </div>
      <div class="cover-edition"></div>
    </div>`;
  const find = <T extends HTMLElement>(selector: string) => cover.querySelector<T>(selector)!;
  const write = (now: TitleInfo) => {
    find('.cover-art').style.backgroundImage = `url("${now.art}")`;
    find('.cover-enter b').textContent = now.fresh ? '입문한다' : '이어 하기';
    find('.cover-enter span').textContent = now.fresh ? '삼류 초입에서 시작한다' : `${now.stage} · 플레이 ${now.played}`;
    // '3시간 20분은', '45초는'. 초로 끝날 때만 받침이 없다
    find('.cover-away').textContent = now.away ? `자리를 비운 ${now.away}${now.away.endsWith('초') ? '는' : '은'} 폐관 수련으로 셈한다` : '';
    find('.cover-edition').textContent = `${now.version}판`;
  };
  write(info);
  document.body.appendChild(cover);

  // 붓글씨의 글꼴이 준비되면 내용을 띄운다. 오래 걸리면 기다리지 않는다
  const ready = () => cover.classList.add('ready');
  const fonts = document.fonts?.load('1em "East Sea Dokdo"', '무림문파');
  if (fonts) void Promise.race([fonts, new Promise((done) => window.setTimeout(done, FONT_WAIT_MS))]).then(ready, ready);
  else ready();

  const enter = find<HTMLButtonElement>('.cover-enter');
  enter.focus({ preventScroll: true });

  const entered = new Promise<void>((resolve) => {
    cover.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'settings') on.settings();
      else if (act === 'credits') on.credits();
      else if (act === 'enter' && !cover.classList.contains('opening')) {
        cover.classList.add('opening');
        window.setTimeout(() => cover.remove(), OPEN_MS);
        resolve();
      }
    });
  });
  return { entered, refresh: write };
}
