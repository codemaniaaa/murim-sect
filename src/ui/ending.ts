import './ending.css';
import { playZenith } from './zenith';
import { STAMP_MS, prefersCalm } from '../timing';
import { escapeHtml } from './escape';
import { folioAsset, souvenirs } from './folio';
import { cycleTab, lockSiblings } from './modal-focus';
import type { EndingGoal, epilogue } from './epilogue';

/** 끝맺음 장면에 적을 것. 지금의 진행에서 뽑아 넘겨받는다 */
type LastPage = ReturnType<typeof epilogue>;
export interface EndingInfo {
  /** 글이 오르는 동안에도 게임이 진행되므로 마지막 장을 펼칠 때 읽는다. */
  read: () => LastPage;
  replay?: boolean;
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
}

export interface EndingHandle {
  /** 선택한 목표가 없으면 수련하던 곳으로 돌아간다. */
  closed: Promise<EndingGoal | undefined>;
}

/** 글이 오르기 전에 제목만 보이는 시간(밀리초) */
const HOLD_MS = 2600;
/** 글이 오르는 빠르기. 1초에 몇 rem인가 */
const ROLL_REM_PER_SECOND = 3.6;
/** 닫히는 시간(밀리초). 스타일의 것보다 조금 길게 잡는다 */
const CLOSE_MS = 700;

function choices(items: LastPage['goals'], heading: string, kind: 'challenge' | 'reward') {
  if (!items.length) return '';
  const rows = items.map(({ id, label, detail }) =>
    `<button data-goal="${id}"><b>${escapeHtml(label)}</b><span>${escapeHtml(detail)}</span><i aria-hidden="true">›</i></button>`,
  ).join('');
  return `<section class="ending-goals ${kind}">
    <h3>${heading}${kind === 'challenge' ? ' <small>선택</small>' : ''}</h3>${rows}
  </section>`;
}

function letter({ home, goals, rewards, record }: LastPage) {
  const print = souvenirs.at(-1)!;
  const message = record ? '“발소리만 듣고도 알았습니다. 어서 오십시오, 장문인.”'
    : '“장문인, 산 아래까지 검 소리가 들립니다. 이번엔 아이들 소리입니다.”';
  return `${home ? `
    <div class="ending-letter">
      <div class="ending-portrait" aria-hidden="true"></div>
      <div><b>첫 제자 소하${record ? '의 인사' : '의 서신'}</b><p>${message}</p></div>
    </div>
    <p class="ending-home"><span>지금의 문파</span> ${escapeHtml(home)}</p>`
    : '<p>산문에서 시작한 길이 마침내 하늘에 닿았다.</p>'}
    ${record ? `<p class="ending-record">${escapeHtml(record)}</p>` : ''}
    ${choices(goals, '남은 도전', 'challenge')}
    ${choices(rewards, '받을 보상', 'reward')}
    ${record ? `<button class="ending-print" data-goal="painting">
      <img alt="" src="${folioAsset(print.fallback)}">
      <span>기념화 감상<b>${escapeHtml(print.title)}</b></span><i aria-hidden="true">›</i>
    </button>` : ''}`;
}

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
  screen.innerHTML = `
    <div class="ending-sky" aria-hidden="true"></div>
    <canvas class="zenith-art" aria-hidden="true"></canvas>
    <div class="ending-shade" aria-hidden="true"></div>
    <div class="ending-gate">
      <i class="ending-glow" aria-hidden="true"></i>
      <button class="ending-reunion" aria-expanded="false" hidden>
        <img class="ending-picture" alt="산문 앞에서 장문인을 맞이하는 첫 제자 소하"><span class="ending-zoom">그림 펼치기</span>
      </button>
    </div>
    <div class="ending-side">
      <header class="ending-head">
        <h1 class="ending-name">선계의 문이 열렸다</h1>
        <p class="ending-played">입문한 지 ${escapeHtml(info.played)} 만에</p>
      </header>
      <div class="ending-window" tabindex="0" aria-label="지나온 길과 만든 이들">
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
            <p class="ending-small">무림 문파 · ${escapeHtml(info.version)}판</p>
          </section>
        </div>
        <section class="ending-final" hidden>
          <div class="ending-signature">
            <i class="seal ending-seal" aria-hidden="true"><span>完</span></i>
            <h2 class="ending-title">무림 문파 <span class="ending-caption">선협편 끝</span></h2>
          </div>
          <div class="ending-message"></div>
        </section>
      </div>
      <div class="ending-foot">
        <button class="ending-skip" data-act="skip">결말 보기</button>
        <button class="ending-close" data-act="close" hidden>수련을 잇는다</button>
      </div>
    </div>`;
  const find = <T extends HTMLElement>(selector: string) => screen.querySelector<T>(selector)!;
  find('.ending-sky').style.backgroundImage = `url("${info.art}")`;
  const opener = document.activeElement;
  document.body.appendChild(screen);
  const stopGate = playZenith(screen, { kind: 'gate' });
  const unlock = lockSiblings(screen);

  const pane = find('.ending-window');
  const roll = find('.ending-roll');
  const final = find('.ending-final');
  const reunion = find<HTMLButtonElement>('.ending-reunion');
  const picture = find<HTMLImageElement>('.ending-picture');
  let expanded = false;
  let page: LastPage | undefined;
  function expand(on: boolean) {
    expanded = on;
    find('.ending-side').inert = on;
    reunion.setAttribute('aria-expanded', String(on));
    find('.ending-zoom').textContent = on ? '그림 접기' : '그림 펼치기';
    reunion.focus({ preventScroll: true });
  }
  reunion.addEventListener('click', () => expand(!expanded));
  function showPage(current: LastPage) {
    page = current;
    find('.ending-message').innerHTML = letter(current);
    if (current.home) {
      const folder = new URL(`${import.meta.env.BASE_URL}assets/`, document.baseURI);
      find('.ending-portrait').style.backgroundImage = `url("${new URL('tier-1.webp', folder)}"), url("${new URL('thumb-bg-2.webp', folder)}")`;
    }
    if (current.record && !picture.getAttribute('src')) {
      picture.onload = () => { if (!final.hidden && page?.record) reunion.hidden = false; };
      picture.src = `${import.meta.env.BASE_URL}assets/ending-homecoming.webp`;
    }
  }
  const seal = find('.ending-seal');
  const skip = find<HTMLButtonElement>('[data-act="skip"]');
  const close = find<HTMLButtonElement>('[data-act="close"]');

  let motion: Animation | null = null;
  let hold = 0;
  let sealTimer = 0;
  let settled = false;

  function view(conclusion: boolean, offset = 0) {
    roll.hidden = conclusion;
    final.hidden = !conclusion;
    if (conclusion) showPage(info.read());
    const complete = !!(conclusion && page?.record);
    reunion.hidden = !complete || !picture.naturalWidth;
    find('.ending-name').textContent = complete ? '다시 산문 앞에서' : '선계의 문이 열렸다';
    find('.ending-played').textContent = complete ? `선계의 문을 열기까지 ${info.played}` : `입문한 지 ${info.played} 만에`;
    find('.ending-caption').textContent = complete ? '완전 정복' : '선협편 끝';
    pane.classList.toggle('at-end', conclusion);
    pane.setAttribute('aria-label', complete ? '완전 정복' : conclusion ? '선협편 끝' : '지나온 길과 만든 이들');
    skip.textContent = conclusion ? '지나온 길' : '결말 보기';
    pane.scrollTop = offset;
  }

  /**
   * 글이 다 올랐다. 그 자리에 멈추고 손으로 올려 볼 수 있게 한다.
   * natural이 참일 때(글이 끝까지 올라 자연스럽게 멈춘 때)만 '完' 낙관이 눌려 찍힌다.
   * 손으로 건너뛰었거나 굴려 멈췄거나 연출을 줄였으면 낙관이 찍힌 채로 보인다
   */
  const settle = (toEnd: boolean, natural = false) => {
    if (settled) {
      if (toEnd) view(true);
      return;
    }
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
    screen.classList.add('settled');
    close.hidden = false;
    view(toEnd, offset);
    if (natural && !prefersCalm()) {
      seal.classList.remove('stamp');
      void seal.offsetWidth;
      seal.classList.add('stamp');
      sealTimer = window.setTimeout(() => seal.classList.remove('stamp'), STAMP_MS);
    }
    if (toEnd && !screen.inert) close.focus({ preventScroll: true });
  };

  const start = () => {
    if (settled) return;
    // 연출을 줄였으면 바로 결말을 보여 주고, 지나온 길은 손으로 읽는다
    if (prefersCalm() || typeof roll.animate !== 'function') {
      settle(true);
      return;
    }
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const from = pane.clientHeight;
    const to = -roll.scrollHeight;
    const duration = ((from - to) / (ROLL_REM_PER_SECOND * rem)) * 1000;
    motion = roll.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration, easing: 'linear', fill: 'both' });
    motion.onfinish = () => settle(true, true);
  };

  // 붓글씨의 글꼴이 준비되면 제목을 띄우고, 잠깐 둔 뒤에 글을 올린다
  const ready = () => {
    if (screen.classList.contains('closing') || !screen.isConnected) return;
    screen.classList.add('ready');
    if (info.replay && !settled) settle(true);
    else if (!settled) hold = window.setTimeout(start, prefersCalm() ? 0 : HOLD_MS);
  };
  const fonts2 = document.fonts?.load('1em "East Sea Dokdo"', '선계의문이열렸다무림파');
  if (fonts2) void Promise.race([fonts2, new Promise((done) => window.setTimeout(done, 1500))]).then(ready, ready);
  else ready();

  // 손으로 굴리거나 창의 크기가 바뀌면 그 자리에서 멈춘다
  const halt = () => settle(false);
  pane.addEventListener('wheel', halt, { passive: true });
  pane.addEventListener('touchmove', halt, { passive: true });
  window.addEventListener('resize', halt);

  const closed = new Promise<EndingGoal | undefined>((resolve) => {
    const leave = (goal?: EndingGoal) => {
      if (screen.classList.contains('closing')) return;
      screen.classList.add('closing');
      stopGate?.();
      window.clearTimeout(hold);
      window.clearTimeout(sealTimer);
      motion?.cancel();
      window.removeEventListener('resize', halt);
      document.removeEventListener('keydown', onKey, true);
      const wasInert = screen.inert;
      screen.inert = true;
      if (!wasInert) {
        unlock();
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
      }
      window.setTimeout(() => screen.remove(), CLOSE_MS);
      resolve(goal);
    };
    const onKey = (e: KeyboardEvent) => {
      if (screen.inert) return;
      cycleTab(e, screen);
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      // 결말을 읽지 못하고 닫히지 않게 한다.
      if (expanded) expand(false);
      else if (!final.hidden) leave();
      else settle(true);
    };
    document.addEventListener('keydown', onKey, true);
    screen.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      if (button === skip) {
        if (!final.hidden) view(false);
        else settle(true);
      } else if (button === close) leave();
      else if (page && !final.hidden && button.dataset.goal) {
        const current = info.read();
        if (button.dataset.goal === 'painting' && current.record) return leave('painting');
        const goal = [...current.goals, ...current.rewards].find((g) => g.id === button.dataset.goal);
        if (goal) leave(goal.id);
        else {
          view(true);
          pane.focus({ preventScroll: true });
        }
      }
    });
  });
  // 글쇠가 이 화면에 닿게 한다. 단추에 테가 둘리지 않도록 화면 자체를 잡는다
  screen.tabIndex = -1;
  screen.focus({ preventScroll: true });
  return { closed };
}
