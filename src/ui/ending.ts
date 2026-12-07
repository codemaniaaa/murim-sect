import './ending.css';
import { STAMP_MS, prefersCalm } from '../timing';
import { escapeHtml } from './escape';
import { cycleTab, lockSiblings } from './modal-focus';

/** 끝맺음 장면에 적을 것. 지금의 진행에서 뽑아 넘겨받는다 */
export interface EndingInfo {
  /** 문을 열기까지의 플레이 시간을 적은 글 */
  played: string;
  /** 지나온 길. 처음 이룬 일과 그때 */
  journey: { label: string; when: string }[];
  /** 지금까지의 셈 */
  tally: [string, string][];
  /** 만든 이들 */
  credits: { role: string; name: string; note?: string }[];
  /** 실은 글꼴 */
  fonts: { name: string; by: string }[];
  /** 화면 가득 깔 그림의 주소. 왼쪽에 열린 문과 주인공이 있고 오른쪽은 글을 올릴 빈 하늘이다 */
  art: string;
  /** 판의 번호 */
  version: string;
  /** 남은 금제의 수. 없으면 0 */
  sealsLeft: number;
}

export interface EndingHandle {
  /** '수련을 잇는다'를 누르면 풀린다 */
  closed: Promise<void>;
}

/** 글이 오르기 전에 제목만 보이는 시간(밀리초) */
const HOLD_MS = 2600;
/** 글이 오르는 빠르기. 1초에 몇 rem인가 */
const ROLL_REM_PER_SECOND = 3.6;
/** 닫히는 시간(밀리초). 스타일의 것보다 조금 길게 잡는다 */
const CLOSE_MS = 700;

/**
 * 끝맺음 장면. 선계의 문이 열렸을 때 한 번 보인다.
 * 열린 문 앞에 선 주인공의 그림을 가득 깔고, 그 곁의 빈 하늘로 지나온 길과 만든 이들이 아래에서 위로 오른다.
 * 다 오르면 멈추고, 그 뒤로는 손으로 올려 다시 읽을 수 있다. 게임은 그동안에도 돈다.
 */
export function showEnding(info: EndingInfo): EndingHandle {
  const screen = document.createElement('div');
  screen.className = 'ending';
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-label', '끝맺음');
  const journey = info.journey.map((e) => `<li><span>${escapeHtml(e.label)}</span><i aria-hidden="true"></i><b>${escapeHtml(e.when)}</b></li>`).join('');
  const tally = info.tally.map(([k, v]) => `<li><span>${escapeHtml(k)}</span><i aria-hidden="true"></i><b>${escapeHtml(v)}</b></li>`).join('');
  const credits = info.credits
    .map((c) => `<div><dt>${escapeHtml(c.role)}</dt><dd><b>${escapeHtml(c.name)}</b>${c.note ? `<span>${escapeHtml(c.note)}</span>` : ''}</dd></div>`)
    .join('');
  const fonts = info.fonts.map((f) => `<div><dt>${escapeHtml(f.name)}</dt><dd><span>${escapeHtml(f.by)}</span></dd></div>`).join('');
  const left =
    info.sealsLeft > 0
      ? `문 너머는 아직 그려지지 않았다. 수련은 이어지고, 금제가 ${info.sealsLeft}개 남았다.`
      : '문 너머는 아직 그려지지 않았다. 수련은 이어진다.';
  screen.innerHTML = `
    <div class="ending-sky" aria-hidden="true"></div>
    <div class="ending-shade" aria-hidden="true"></div>
    <div class="ending-gate" aria-hidden="true"><i class="ending-glow"></i></div>
    <div class="ending-side">
      <header class="ending-head">
        <h1 class="ending-name">선계의 문이 열렸다</h1>
        <p class="ending-played">입문한 지 ${escapeHtml(info.played)} 만에</p>
      </header>
      <div class="ending-window" tabindex="0">
        <div class="ending-roll">
          <section>
            <h2>지나온 길</h2>
            <ol class="ending-ledger">${journey}</ol>
          </section>
          <section>
            <h2>지금까지의 셈</h2>
            <ul class="ending-ledger">${tally}</ul>
          </section>
          <section>
            <h2>만든 이들</h2>
            <dl class="ending-credits">${credits}</dl>
          </section>
          <section>
            <h2>글꼴</h2>
            <dl class="ending-credits ending-fonts">${fonts}</dl>
            <p class="ending-small">세 글꼴 모두 SIL Open Font License 1.1</p>
          </section>
          <section class="ending-final">
            <i class="seal ending-seal" aria-hidden="true"><span>完</span></i>
            <p class="ending-title">무림 문파</p>
            <p class="ending-part">선협편 끝 · ${escapeHtml(info.version)}판</p>
            <p class="ending-left">${left}</p>
          </section>
        </div>
      </div>
      <div class="ending-foot">
        <button class="ending-skip" data-act="skip">건너뛴다</button>
        <button class="ending-close" data-act="close" hidden>수련을 잇는다</button>
      </div>
    </div>`;
  const find = <T extends HTMLElement>(selector: string) => screen.querySelector<T>(selector)!;
  find('.ending-sky').style.backgroundImage = `url("${info.art}")`;
  const opener = document.activeElement;
  document.body.appendChild(screen);
  const unlock = lockSiblings(screen);

  const pane = find('.ending-window');
  const roll = find('.ending-roll');
  const seal = find('.ending-seal');
  const skip = find<HTMLButtonElement>('[data-act="skip"]');
  const close = find<HTMLButtonElement>('[data-act="close"]');

  let motion: Animation | null = null;
  let hold = 0;
  let sealTimer = 0;
  let settled = false;

  /**
   * 글이 다 올랐다. 그 자리에 멈추고 손으로 올려 볼 수 있게 한다.
   * natural이 참일 때(글이 끝까지 올라 자연스럽게 멈춘 때)만 '完' 낙관이 눌려 찍힌다.
   * 손으로 건너뛰었거나 굴려 멈췄거나 연출을 줄였으면 낙관이 찍힌 채로 보인다
   */
  const settle = (toEnd: boolean, natural = false) => {
    if (settled) return;
    settled = true;
    window.clearTimeout(hold);
    // 손이 닿은 자리에서 멈출 때는 지금 보이는 곳을 그대로 잇는다
    let offset = 0;
    if (motion && !toEnd) {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(roll).transform);
      offset = Math.max(0, -matrix.m42);
    }
    motion?.cancel();
    motion = null;
    const skipFocused = document.activeElement === skip || skip.contains(document.activeElement);
    screen.classList.add('settled');
    if (natural && !prefersCalm()) {
      seal.classList.remove('stamp');
      void seal.offsetWidth;
      seal.classList.add('stamp');
      sealTimer = window.setTimeout(() => seal.classList.remove('stamp'), STAMP_MS);
    }
    pane.scrollTop = toEnd ? pane.scrollHeight : offset;
    skip.hidden = true;
    close.hidden = false;
    if ((toEnd || skipFocused) && !screen.inert) close.focus({ preventScroll: true });
  };

  const start = () => {
    if (settled) return;
    // 연출을 줄였으면 오르는 글 없이 처음부터 손으로 읽는다
    if (prefersCalm() || typeof roll.animate !== 'function') {
      settle(false);
      return;
    }
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const from = pane.clientHeight;
    const to = -(roll.scrollHeight - pane.clientHeight);
    const duration = ((from - to) / (ROLL_REM_PER_SECOND * rem)) * 1000;
    motion = roll.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration, easing: 'linear', fill: 'both' });
    motion.onfinish = () => settle(true, true);
  };

  // 붓글씨의 글꼴이 준비되면 제목을 띄우고, 잠깐 둔 뒤에 글을 올린다
  const ready = () => {
    screen.classList.add('ready');
    hold = window.setTimeout(start, prefersCalm() ? 0 : HOLD_MS);
  };
  const fonts2 = document.fonts?.load('1em "East Sea Dokdo"', '선계의문이열렸다무림파');
  if (fonts2) void Promise.race([fonts2, new Promise((done) => window.setTimeout(done, 1500))]).then(ready, ready);
  else ready();

  // 손으로 굴리거나 창의 크기가 바뀌면 그 자리에서 멈춘다
  const halt = () => settle(false);
  pane.addEventListener('wheel', halt, { passive: true });
  pane.addEventListener('touchmove', halt, { passive: true });
  window.addEventListener('resize', halt);

  const closed = new Promise<void>((resolve) => {
    const leave = () => {
      if (screen.classList.contains('closing')) return;
      screen.classList.add('closing');
      window.clearTimeout(hold);
      window.clearTimeout(sealTimer);
      window.removeEventListener('resize', halt);
      document.removeEventListener('keydown', onKey, true);
      const wasInert = screen.inert;
      screen.inert = true;
      if (!wasInert) {
        unlock();
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
      }
      window.setTimeout(() => screen.remove(), CLOSE_MS);
      resolve();
    };
    const onKey = (e: KeyboardEvent) => {
      if (screen.inert) return;
      cycleTab(e, screen);
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      // 오르는 동안에는 끝으로 건너뛰고, 다 오른 뒤에는 닫는다
      if (settled) leave();
      else settle(true);
    };
    document.addEventListener('keydown', onKey, true);
    screen.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'skip') settle(true);
      else if (act === 'close') leave();
    });
  });
  // 글쇠가 이 화면에 닿게 한다. 단추에 테가 둘리지 않도록 화면 자체를 잡는다
  screen.tabIndex = -1;
  screen.focus({ preventScroll: true });
  return { closed };
}
