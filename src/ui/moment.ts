import './moment.css';
import { playZenith, trialOverlay } from './zenith';
import { MOMENT_TIMING } from '../timing';
import { cycleTab, lockSiblings } from './modal-focus';

/**
 * 큰 순간. 게임을 나누는 고비 넷에 그림 한 장을 화면 가득 띄운다.
 * 이름은 강호 기록의 열쇠와 같다. 그 일을 처음 이룬 때가 거기에 적혀 있다.
 */
export type MomentId = 'rebirth' | 'summit' | 'ascend' | 'kalpa';

export interface MomentDef {
  id: MomentId;
  /** 그림 파일의 이름. public/assets에 있다 */
  file: string;
  /** 붓글씨로 적는 제목 */
  title: string;
  /** 제목 곁에 찍히는 낙관 한자. 알림에서 찍힌 것과 같다 */
  seal: string;
  /** 제목 밑의 한 줄 */
  line: string;
  /**
   * 창이 그림보다 넓어 위아래가 잘릴 때 그림의 어디를 남기는가. 0은 위 끝, 100은 아래 끝이다.
   * 등선의 문은 지붕이 그림의 위쪽에 닿아 있어서 위를 덜 자른다.
   */
  focus: number;
  /** 무대의 연출이 끝나기를 기다리는 시간(밀리초). 그 뒤에 그림이 뜬다 */
  after: number;
}

/** 이야기의 차례다 */
export const MOMENTS: MomentDef[] = [
  { id: 'rebirth', file: 'scene-rebirth.jpg', title: '환골탈태', seal: '換', line: '낡은 몸을 벗었다. 쌓은 내공에 따라 근골을 얻고, 삼류 초입에서 다시 오른다', focus: 78, after: MOMENT_TIMING.rebirth.pictureAt! },
  { id: 'summit', file: 'scene-summit.jpg', title: '천하제일', seal: '頂', line: '강호 서열의 백 명을 모두 꺾었다. 더 오를 곳은 하늘뿐이다', focus: 100, after: MOMENT_TIMING.summit.pictureAt! },
  { id: 'ascend', file: 'scene-ascend.jpg', title: '등선', seal: '仙', line: '강호를 떠나 선계에 든다. 남은 문파가 향화를 올려 보낸다', focus: 42, after: MOMENT_TIMING.ascend.pictureAt! },
  { id: 'kalpa', file: 'scene-tribulation.jpg', title: '천겁', seal: '劫', line: '번개 아홉 줄기를 견뎠다. 선골을 얻고, 연기 초입에서 다시 오른다', focus: 100, after: MOMENT_TIMING.kalpa.pictureAt! },
];

export function momentOf(id: string): MomentDef | undefined {
  return MOMENTS.find((m) => m.id === id);
}

export interface MomentInfo {
  def: MomentDef;
  /** 그림의 주소 */
  art: string;
  /** 그 일을 이룬 때를 적은 글. 모르면 빈 글 */
  when: string;
  trial?: { sawTrial: boolean; guard: boolean; thunder: () => void };
}

export interface MomentHandle {
  /** 걷히면 풀린다 */
  closed: Promise<void>;
}

/** 뜬 직후에 누른 것은 받지 않는 시간(밀리초). 단추를 잇달아 누르다가 그림을 못 보고 넘기지 않게 한다 */
const GUARD_MS = 900;
/** 걷히는 시간(밀리초). 스타일의 것보다 조금 길게 잡는다 */
const CLOSE_MS = 600;
/** 그림을 기다리는 가장 긴 시간(밀리초). 이 안에 받지 못하면 띄우지 않는다 */
const LOAD_LIMIT_MS = 8000;

/** 화살표 글쇠 한 번과 쪽 글쇠 한 번에 굴리는 몫. 글이 보이는 높이에 견준 값이라 배율을 올려도 같은 만큼 넘어간다 */
const SCROLL_LINE = 1 / 6;
const SCROLL_PAGE = 0.85;

/**
 * 글쇠 하나가 글을 얼마나 굴리는가(픽셀, 아래쪽이 양수). 굴리는 글쇠가 아니면 null.
 * 한 쪽(PageDown)은 보이는 높이보다 조금 덜 굴려서 읽던 줄이 화면에 남게 한다.
 * 스페이스는 여기에 없다. 이 화면에서는 걷는 글쇠다
 */
export function scrollStepOf(key: string, viewHeight: number): number | null {
  if (key === 'ArrowDown') return viewHeight * SCROLL_LINE;
  if (key === 'ArrowUp') return -viewHeight * SCROLL_LINE;
  if (key === 'PageDown') return viewHeight * SCROLL_PAGE;
  if (key === 'PageUp') return -viewHeight * SCROLL_PAGE;
  if (key === 'End') return Infinity;
  if (key === 'Home') return -Infinity;
  return null;
}

/** 그림을 미리 받아 둔다. 받으면 true, 받지 못하면 false */
export function loadMomentArt(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    const limit = window.setTimeout(() => resolve(false), LOAD_LIMIT_MS);
    image.onload = () => {
      window.clearTimeout(limit);
      resolve(true);
    };
    image.onerror = () => {
      window.clearTimeout(limit);
      resolve(false);
    };
    image.src = url;
  });
}

/**
 * 큰 순간의 그림을 띄운다. 그림이 화면을 가득 채우고 아래쪽에 붓글씨 제목과 한 줄이 놓인다.
 * 아무 데나 누르거나 Esc, Enter를 누르면 걷힌다. 게임은 그 밑에서 계속 돈다.
 */
export function showMoment(info: MomentInfo): MomentHandle {
  const screen = document.createElement('div');
  screen.className = 'moment';
  screen.dataset.moment = info.def.id;
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-label', info.def.title);
  screen.innerHTML = `
    <div class="moment-art" aria-hidden="true"></div>
    ${info.trial ? trialOverlay : ''}
    <div class="moment-shade" aria-hidden="true"></div>
    <div class="moment-caption">
      <div class="moment-head">
        <h1 class="moment-name"></h1>
        <i class="seal moment-seal" aria-hidden="true"></i>
      </div>
      <p class="moment-line"></p>
      <p class="moment-when"></p>
      <button class="moment-go">이어 간다</button>
    </div>`;
  const find = <T extends HTMLElement>(selector: string) => screen.querySelector<T>(selector)!;
  const caption = find('.moment-caption');
  const art = find('.moment-art');
  art.style.backgroundImage = `url("${info.art}")`;
  art.style.setProperty('--focus', `${info.def.focus}%`);
  find('.moment-name').textContent = info.def.title;
  find('.moment-seal').textContent = info.def.seal;
  find('.moment-line').textContent = info.def.line;
  const when = find('.moment-when');
  when.textContent = info.when;
  when.hidden = info.when === '';
  const opener = document.activeElement;
  // 좁은 창에서는 이 화면이 떠 있는 동안 본문을 가로로 잘라 둔다(moment.css). 그동안 문서가 창만큼 좁아져서
  // 가로로 밀어 둔 자리가 왼쪽 끝으로 돌아간다. 걷은 뒤에 보던 자리로 되돌리려고 적어 둔다
  const left = window.scrollX;
  document.body.appendChild(screen);
  const stopTrial = info.trial && playZenith(screen, { kind: 'trial', ...info.trial });
  const unlock = lockSiblings(screen);

  // 붓글씨의 글꼴이 준비되면 제목을 긋는다
  const ready = () => screen.classList.add('ready');
  const fonts = document.fonts?.load('1em "East Sea Dokdo"', info.def.title);
  if (fonts) void Promise.race([fonts, new Promise((done) => window.setTimeout(done, 1500))]).then(ready, ready);
  else ready();

  const born = performance.now();
  const closed = new Promise<void>((resolve) => {
    const leave = () => {
      if (performance.now() - born < GUARD_MS || screen.classList.contains('closing')) return;
      screen.classList.add('closing');
      stopTrial?.();
      window.setTimeout(() => {
        document.removeEventListener('keydown', onKey, true);
        screen.remove();
        if (window.scrollX !== left) window.scrollTo({ left, top: window.scrollY, behavior: 'instant' });
        // 다른 창이 진행을 맡은 동안에는 그 알림이 포커스를 계속 갖는다.
        if (!screen.inert) {
          unlock();
          if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
        }
        resolve();
      }, CLOSE_MS);
    };
    const onKey = (e: KeyboardEvent) => {
      if (screen.inert) return;
      cycleTab(e, screen);
      if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLElement && e.target.matches('.zenith-replay')) {
        e.stopPropagation();
        return;
      }
      // 글이 자리보다 길어 굴려야 할 때(세로 화면에서 배율을 크게 올렸을 때) 글쇠로도 끝까지 읽을 수 있게 한다.
      // 포커스는 화면 자체에 있어서 브라우저는 이 글이 아니라 밑에 깔린 화면을 굴린다
      const step = scrollStepOf(e.key, caption.clientHeight);
      if (step !== null && caption.scrollHeight > caption.clientHeight + 1) {
        e.preventDefault();
        e.stopPropagation();
        caption.scrollTop = Math.max(0, Math.min(caption.scrollHeight, caption.scrollTop + step));
        return;
      }
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
      // 밑에 깔린 화면의 단추가 함께 눌리지 않게 여기서 받는다
      e.preventDefault();
      e.stopPropagation();
      leave();
    };
    document.addEventListener('keydown', onKey, true);
    screen.addEventListener('click', leave);
  });
  // 글쇠가 이 화면에 닿게 한다. 단추에 테가 둘리지 않도록 화면 자체를 잡는다
  screen.tabIndex = -1;
  screen.focus({ preventScroll: true });
  return { closed };
}
