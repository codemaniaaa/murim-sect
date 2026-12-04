import { formatDuration } from '../core/format';
import * as B from '../core/balance';
import * as G from '../core/game';

/**
 * 길잡이. 처음 몇 분 동안 무엇을 누를지 쪽지 한 장으로 짚어 준다.
 * 게임을 멈추지 않는다. 짚은 것을 누르면 다음으로 넘어가고, 쪽지의 '다음'으로 넘겨도 된다.
 * 어디까지 보았는지는 저장과 따로 이 브라우저에 적는다.
 */

const STORE_KEY = 'murim-sect-guide';
const DONE = 'done';
/** 화면 틀이 이보다 좁으면(픽셀) 쪽지를 곁에 놓지 않고 띠로 붙인다 */
const NARROW_PX = 560;

interface Step {
  /** 짚을 화면 요소의 이름 */
  target: string;
  /** 쪽지를 놓을 쪽. 그때 눌러야 할 단추를 가리지 않는 쪽으로 정해 둔다 */
  side: 'above' | 'below';
  title: string;
  text: string;
  /** 이 쪽지를 보일 때가 됐는가. 아직이면 쪽지 없이 기다린다 */
  ready(s: G.GameState): boolean;
  /** 짚은 일을 했는가. 했으면 다음으로 넘어간다 */
  done(s: G.GameState): boolean;
}

const always = () => true;

export const GUIDE_STEPS: Step[] = [
  {
    target: 'buy-mentalArt',
    side: 'below',
    title: '심법을 올린다',
    text: '내공이 모이면 눌러서 심법을 올린다. 심법이 높을수록 내공이 빨리 쌓인다',
    ready: always,
    done: (s) => s.skills.mentalArt >= 3,
  },
  {
    target: 'breath',
    side: 'above',
    title: '호흡을 가다듬는다',
    text: `누르면 ${B.BREATH_DURATION}초 동안 내공 생산이 ${B.BREATH_MULT}배가 된다. 끝나면 다시 누를 수 있다`,
    ready: always,
    done: (s) => G.breathActive(s),
  },
  {
    target: 'realm-next',
    // 위에 띄우면 쪽지가 '다음 경지'를 가린다. 그 줄과 함께 읽혀야 한다
    side: 'below',
    title: '다음에 열릴 것',
    text: `무엇이 언제 열리는지 다음 경지 아래에 적힌다. 지금은 심법을 ${B.SWORD_UNLOCK_LEVEL}레벨까지 올리면 검법과 비무가 열린다`,
    ready: always,
    done: (s) => G.duelUnlocked(s),
  },
  {
    target: 'challenge',
    side: 'above',
    title: '비무에 나선다',
    text: '강호 서열의 상대와 겨룬다. 이기면 명성을 얻는다. 검법을 올리면 더 세게 친다',
    ready: (s) => G.duelUnlocked(s),
    done: (s) => s.duel !== null || s.rank > 0,
  },
  {
    target: 'break',
    side: 'above',
    title: '돌파한다',
    text: `내공과 명성을 채워 돌파하면 내공 생산과 공격·체력이 ${B.STAGE_MULT}배가 된다`,
    ready: (s) => G.canBreakthrough(s) || s.stage > 0,
    done: (s) => s.stage > 0,
  },
  {
    target: 'settings-open',
    // 설정 단추는 머리 줄의 끝에 있다. 그 아래에 띄운다
    side: 'below',
    title: '자리를 비워도 된다',
    text: `창을 닫아도 수련은 이어진다. ${formatDuration(B.SECLUSION_DEEP_AFTER)} 넘게 비우면 돌아올 때 수련 결과를 보여 준다. 길잡이는 여기까지다. 다시 읽고 싶으면 설정의 도움말을 연다`,
    ready: (s) => s.stage > 0,
    // 마지막 쪽지는 읽고 직접 닫는다
    done: () => false,
  },
];

function read(): string | null {
  try {
    return window.localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
}

function write(value: string): void {
  try {
    window.localStorage.setItem(STORE_KEY, value);
  } catch {
    // 저장소를 쓸 수 없으면 이번에만 기억한다
  }
}

/** 갓 시작한 진행인가. 길잡이는 여기서만 저절로 시작한다 */
export function freshStart(s: G.GameState): boolean {
  return s.time < 30 && s.stage === 0 && s.peak === 0 && s.rebirths === 0 && !s.ascended;
}

/**
 * 적어 둔 것에서 이어 볼 쪽지의 번호를 정한다. 다 보았으면 -1.
 * 적어 둔 것이 없으면 갓 시작한 진행일 때만 처음부터 본다. 길잡이가 생기기 전부터 하던 사람에게는 띄우지 않는다.
 */
export function resumeStep(stored: string | null, fresh: boolean): number {
  if (stored === null) return fresh ? 0 : -1;
  if (stored === DONE) return -1;
  const step = Number(stored);
  return Number.isInteger(step) && step >= 0 && step < GUIDE_STEPS.length ? step : -1;
}

/** 화면에서 잰 자리. 창의 왼쪽 위에서 잰 픽셀이다 */
interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface NotePlace {
  /** 쪽지를 기준점에서 얼마나 옮기는가(픽셀) */
  left: number;
  top: number;
  /** 쪽지가 짚을 것의 어느 쪽에 놓였는가. none이면 곁에 놓지 않고 띠로 붙였다 */
  side: 'above' | 'below' | 'none';
  /** 화살표가 쪽지의 왼쪽 끝에서 얼마나 떨어져 있는가(픽셀). 짚을 것의 가운데를 가리킨다 */
  arrow: number;
}

/**
 * 쪽지를 놓을 자리를 셈한다. 받는 자리는 모두 화면에서 잰 것이고, 돌려주는 left와 top만 기준점(origin)에서 잰 것이다.
 * 기준점은 쪽지가 옮겨지기 전에 놓이는 곳이다. 화면 틀이 창 한가운데에 놓여 왼쪽에 빈자리가 있어도,
 * 기준점이 틀의 것이든 문서의 것이든 쪽지는 짚을 것 곁에 놓인다.
 * 좁은 화면에서는 곁에 놓을 자리가 없어서 보이는 자리의 위나 아래 끝에 띠처럼 붙인다.
 */
export function placeNote(o: {
  origin: { left: number; top: number };
  /** 화면 틀. 쪽지가 이 너비를 벗어나지 않게 한다 */
  frame: { left: number; width: number };
  /** 짚을 것. 화면에 보이지 않으면 null */
  target: Spot | null;
  note: { width: number; height: number };
  viewHeight: number;
  prefer: 'above' | 'below';
}): NotePlace {
  const gap = 12;
  const { width, height } = o.note;
  const rect = o.target;
  // 아래의 x와 y는 화면에서 잰 쪽지의 왼쪽 위다
  let x: number;
  let y: number;
  let side: NotePlace['side'];
  let arrow = 0;
  if (rect && o.frame.width >= NARROW_PX) {
    const mid = rect.left + rect.width / 2;
    x = o.frame.left + Math.max(8, Math.min(o.frame.width - width - 8, mid - o.frame.left - width / 2));
    // 정해 둔 쪽에 자리가 없으면 반대쪽에 놓는다
    const bottom = rect.top + rect.height;
    const fitsBelow = bottom + gap + height <= o.viewHeight;
    const fitsAbove = rect.top - gap - height >= 0;
    side = o.prefer === 'below' ? (fitsBelow || !fitsAbove ? 'below' : 'above') : fitsAbove || !fitsBelow ? 'above' : 'below';
    y = side === 'below' ? bottom + gap : rect.top - gap - height;
    arrow = Math.max(14, Math.min(width - 14, mid - x));
  } else {
    // 띠로 붙인다. 짚을 것이 화면의 아래쪽에 있으면 위 끝에, 아니면 아래 끝에 붙여서 그것을 가리지 않는다
    side = 'none';
    x = o.frame.left + Math.max(8, (o.frame.width - width) / 2);
    const low = !!rect && rect.top + rect.height / 2 > o.viewHeight / 2;
    y = low ? 8 : o.viewHeight - height - 8;
  }
  return { left: Math.round(x - o.origin.left), top: Math.round(y - o.origin.top), side, arrow: Math.round(arrow) };
}

export interface GuideHandle {
  /** 화면을 다시 적을 때마다 부른다. 쪽지의 자리를 맞추고, 짚은 일을 했으면 넘긴다 */
  update(s: G.GameState): void;
  /** 처음부터 다시 본다. replay면 짚은 일을 이미 했어도 넘기지 않고 '다음'을 눌러야 넘어간다 */
  start(replay: boolean): void;
}

export function createGuide(host: HTMLElement, find: (id: string) => HTMLElement | null, first: G.GameState): GuideHandle {
  let step = resumeStep(read(), freshStart(first));
  let replay = false;
  let marked: HTMLElement | null = null;
  let placed = '';

  const note = document.createElement('div');
  note.className = 'guide';
  note.hidden = true;
  note.innerHTML = `
    <i class="guide-arrow" aria-hidden="true"></i>
    <div role="status">
      <div class="guide-head"><span class="guide-tag">길잡이</span><span class="guide-count"></span></div>
      <b class="guide-title"></b>
      <p class="guide-text"></p>
    </div>
    <p class="guide-funds" hidden></p>
    <div class="guide-foot">
      <button class="ghost" data-guide="off">길잡이 끄기</button>
      <button data-guide="next"></button>
    </div>`;
  // 쪽지의 기준점. 쪽지와 같은 곳에 같은 방식으로 놓은 빈 점이라, 이 점이 화면의 어디에 있는지를 재면 쪽지를 얼마나 옮길지 알 수 있다
  const origin = document.createElement('i');
  origin.className = 'guide-origin';
  origin.setAttribute('aria-hidden', 'true');
  host.appendChild(origin);
  host.appendChild(note);
  const part = <T extends HTMLElement>(selector: string) => note.querySelector<T>(selector)!;
  const funds = part('.guide-funds');
  const skills = find('skills')!;

  const unmark = () => {
    marked?.classList.remove('guide-target');
    marked = null;
  };
  const hide = () => {
    note.hidden = true;
    if (note.parentElement !== host) host.appendChild(note);
    note.classList.remove('inline');
    funds.hidden = true;
    placed = '';
    unmark();
  };
  const goto = (next: number) => {
    step = next >= GUIDE_STEPS.length ? -1 : next;
    if (step < 0) replay = false;
    // 다시 보는 중에는 적어 두지 않는다. 이미 다 본 사람이다
    if (!replay) write(step < 0 ? DONE : String(step));
    hide();
  };

  note.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-guide]')?.dataset.guide;
    if (act === 'off') {
      replay = false;
      goto(-1);
    } else if (act === 'next') goto(step + 1);
  });

  /** 쪽지를 짚을 것 곁에 놓는다. 자리는 화면에서 재고, 쪽지의 기준점에서 잰 거리로 바꿔 적는다 */
  const place = (target: HTMLElement | null, prefer: 'above' | 'below') => {
    const frame = host.getBoundingClientRect();
    const rect = target?.getBoundingClientRect();
    const seen = !!rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    const { left, top, side, arrow } = placeNote({
      origin: origin.getBoundingClientRect(),
      frame,
      target: rect && seen ? rect : null,
      note: { width: note.offsetWidth, height: note.offsetHeight },
      viewHeight: window.innerHeight,
      prefer,
    });
    const key = `${left},${top},${side},${arrow}`;
    if (key === placed) return;
    placed = key;
    note.style.transform = `translate(${left}px, ${top}px)`;
    note.dataset.side = side;
    note.style.setProperty('--arrow', `${arrow}px`);
  };

  return {
    update(s) {
      if (step < 0 || host.inert || find('annals-panel')?.hidden === false || find('return')?.hidden === false || document.querySelector('.title, .moment, .ending')) return;
      // 짚은 일을 이미 했으면 쪽지를 띄우지 않고 넘긴다. 한 번에 한 칸만 넘겨서 쪽지가 겹쳐 지나가지 않게 한다
      if (!replay && GUIDE_STEPS[step].done(s)) {
        goto(step + 1);
        return;
      }
      const now = GUIDE_STEPS[step];
      if (!replay && !now.ready(s)) {
        if (!note.hidden) hide();
        return;
      }
      const target = find(now.target);
      const shown = target && !target.hidden ? target : null;
      if (note.hidden) {
        part('.guide-count').textContent = `${step + 1}/${GUIDE_STEPS.length}`;
        part('.guide-title').textContent = now.title;
        part('.guide-text').textContent = now.text;
        part('[data-guide="next"]').textContent = step === GUIDE_STEPS.length - 1 ? '마친다' : '다음';
        // 마지막 쪽지에서는 끄는 단추가 '마친다'와 같은 일을 한다
        part('[data-guide="off"]').hidden = step === GUIDE_STEPS.length - 1;
        note.hidden = false;
      }
      if (marked !== shown) {
        unmark();
        marked = shown;
        marked?.classList.add('guide-target');
      }
      if (step === 0 && shown && host.clientWidth < NARROW_PX) {
        const entering = note.parentElement === host;
        if (entering) {
          skills.before(note);
          note.classList.add('inline');
          note.style.removeProperty('transform');
          note.dataset.side = 'none';
          placed = '';
        }
        const amount = `보유 ${find('qi-label')!.textContent} ${find('qi')!.textContent}`;
        if (funds.textContent !== amount) funds.textContent = amount;
        funds.hidden = false;
        // 좁은 배치에 들어올 때 쪽지와 강화 단추를 한 묶음으로 가운데에 둔다.
        // 글꼴이 뒤늦게 바뀌어 줄이 늘어도 누를 자리가 화면 끝으로 밀리지 않게 한다.
        if (entering) {
          const top = note.getBoundingClientRect().top;
          const bottom = shown.getBoundingClientRect().bottom;
          if (bottom > window.innerHeight - 8 || top < 8) {
            const margin = Math.max(8, (window.innerHeight - (bottom - top)) / 2);
            window.scrollBy({ top: bottom + margin - window.innerHeight, behavior: 'instant' });
          }
        }
      } else {
        if (note.parentElement !== host) {
          host.appendChild(note);
          note.classList.remove('inline');
          funds.hidden = true;
        }
        place(shown, now.side);
      }
    },
    start(again) {
      replay = again;
      step = 0;
      if (!replay) write('0');
      hide();
    },
  };
}
