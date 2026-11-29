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
    text: `누르면 ${B.BREATH_DURATION}초 동안 내공이 ${B.BREATH_MULT}배로 쌓인다. 끝나면 다시 누를 수 있다`,
    ready: always,
    done: (s) => G.breathActive(s),
  },
  {
    target: 'next-panel',
    side: 'below',
    title: '다음에 열릴 것',
    text: `무엇이 언제 열리는지 여기에 적힌다. 지금은 심법을 ${B.SWORD_UNLOCK_LEVEL}레벨까지 올리면 검법과 비무가 열린다`,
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
    text: `내공과 명성이 차면 다음 경지로 넘어간다. 경지가 오르면 전체가 ${B.STAGE_MULT}배가 된다`,
    ready: (s) => G.canBreakthrough(s) || s.stage > 0,
    done: (s) => s.stage > 0,
  },
  {
    target: 'settings-open',
    side: 'above',
    title: '자리를 비워도 된다',
    text: '창을 닫아도 수련은 이어진다. 돌아오면 그동안 쌓인 것을 알려 준다. 길잡이는 여기까지다. 다시 읽고 싶으면 설정의 도움말을 연다',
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
  note.setAttribute('role', 'status');
  note.innerHTML = `
    <i class="guide-arrow" aria-hidden="true"></i>
    <div class="guide-head"><span class="guide-tag">길잡이</span><span class="guide-count"></span></div>
    <b class="guide-title"></b>
    <p class="guide-text"></p>
    <div class="guide-foot">
      <button class="ghost" data-guide="off">길잡이 끄기</button>
      <button data-guide="next"></button>
    </div>`;
  host.appendChild(note);
  const part = <T extends HTMLElement>(selector: string) => note.querySelector<T>(selector)!;

  const unmark = () => {
    marked?.classList.remove('guide-target');
    marked = null;
  };
  const hide = () => {
    note.hidden = true;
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

  /**
   * 쪽지를 짚을 것 곁에 놓는다. 틀(host) 안의 자리로 셈한다.
   * 좁은 화면에서는 곁에 놓을 자리가 없어서 보이는 자리의 위나 아래 끝에 띠처럼 붙인다.
   */
  const place = (target: HTMLElement | null, prefer: 'above' | 'below') => {
    const box = host.getBoundingClientRect();
    const gap = 12;
    const width = note.offsetWidth;
    const height = note.offsetHeight;
    const rect = target?.getBoundingClientRect();
    const seen = !!rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    let left: number;
    let top: number;
    let side: 'below' | 'above' | 'none';
    let arrow = 0;
    const narrow = box.width < NARROW_PX;
    if (rect && seen && !narrow) {
      const mid = rect.left + rect.width / 2;
      left = Math.max(8, Math.min(box.width - width - 8, mid - box.left - width / 2));
      // 정해 둔 쪽에 자리가 없으면 반대쪽에 놓는다
      const fitsBelow = rect.bottom + gap + height <= window.innerHeight;
      const fitsAbove = rect.top - gap - height >= 0;
      side = prefer === 'below' ? (fitsBelow || !fitsAbove ? 'below' : 'above') : fitsAbove || !fitsBelow ? 'above' : 'below';
      top = side === 'below' ? rect.bottom - box.top + gap : rect.top - box.top - gap - height;
      arrow = Math.max(14, Math.min(width - 14, mid - box.left - left));
    } else {
      // 띠로 붙인다. 짚을 것이 화면의 아래쪽에 있으면 위 끝에, 아니면 아래 끝에 붙여서 그것을 가리지 않는다
      side = 'none';
      left = Math.max(8, (box.width - width) / 2);
      const low = !!rect && seen && rect.top + rect.height / 2 > window.innerHeight / 2;
      top = low ? 8 - box.top : window.innerHeight - box.top - height - 8;
    }
    const key = `${Math.round(left)},${Math.round(top)},${side},${Math.round(arrow)}`;
    if (key === placed) return;
    placed = key;
    note.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    note.dataset.side = side;
    note.style.setProperty('--arrow', `${Math.round(arrow)}px`);
  };

  return {
    update(s) {
      if (step < 0) return;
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
      place(shown, now.side);
    },
    start(again) {
      replay = again;
      step = 0;
      if (!replay) write('0');
      hide();
    },
  };
}
