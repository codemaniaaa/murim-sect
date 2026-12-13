import * as G from '../core/game';
import { formatNumber } from '../core/format';
import { prefersCalm } from '../timing';
import { createForecast, duelHint, duelResult, returnAdvice, type Comparison } from './next-action';
import { tidy } from './wrap';
import { hpPercent } from './duel-view';

type DuelEnd = Extract<G.GameEvent, { type: 'duelEnd' }>;

function write(node: HTMLElement, value: string, comparison = false): void {
  // 보통 배수는 앞말에 붙인다. 두 배수를 비교할 때는 화살표 뒤에서 줄을 넘길 수 있어야 한다.
  const text = comparison ? value.replace(' → ', ' → ') : tidy(value);
  if (node.textContent !== text) node.textContent = text;
}

function focusAt(node: HTMLElement): void {
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
}

/** 복귀 족자, 길잡이와 도전 줄은 같은 예측을 읽는다. 클릭은 위치만 옮기고 재화는 쓰지 않는다. */
export function createJourney(find: (id: string) => HTMLElement, getState: () => G.GameState, destinations: {
  openCave(): void;
  openComparison(id: Comparison): void;
  art(id: Comparison): string;
}) {
  const forecast = createForecast();
  const stage = find('stage-wrap');
  const scroll = find('return');
  const body = find('return-body');
  const footer = find('return-advice');
  const art = find('return-art');
  const action = find('return-action');
  const hint = find('duel-hint');
  const battle = find('battle');
  let stageVisible = false;
  let manual = false;
  let last: { event: DuelEnd; until: number } | null = null;
  let focusReturn = false;

  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(([entry]) => {
      stageVisible = entry.intersectionRatio >= 0.55;
    }, { threshold: 0.55 }).observe(stage);
  }
  battle.addEventListener('click', () => focusAt(stage));

  function updateReturn(s: G.GameState, next = forecast(s)) {
    const advice = returnAdvice(s, next);
    const comparison = advice?.action?.comparison;
    if (footer.dataset.comparison !== comparison) {
      if (comparison) {
        footer.dataset.comparison = comparison;
        art.setAttribute('src', destinations.art(comparison));
      } else {
        delete footer.dataset.comparison;
        art.removeAttribute('src');
      }
    }
    if (document.activeElement === action && !advice?.action) find('return-close').focus({ preventScroll: true });
    footer.hidden = !advice;
    write(find('return-text'), advice?.text ?? '', !!comparison);
    action.hidden = !advice?.action;
    const target = advice?.action?.target ?? '';
    if (action.dataset.target !== target) action.dataset.target = target;
    write(action, advice?.action?.label ?? '');
    if (focusReturn && !scroll.closest('[inert]')) {
      focusReturn = false;
      find('return-close').focus({ preventScroll: true });
      find('return-scroll').scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    return advice?.action;
  }

  function close() {
    scroll.hidden = true;
    focusReturn = false;
  }
  find('return-close').addEventListener('click', () => {
    close();
    stage.focus({ preventScroll: true });
  });
  action.addEventListener('click', () => {
    const before = action.dataset.target;
    const next = updateReturn(getState());
    // 클릭 직전 자동 진행으로 목적지가 바뀐 경우, 새 안내를 먼저 읽을 수 있게 둔다.
    if (!next || next.target !== before) return;
    if (next.comparison) {
      close();
      destinations.openComparison(next.comparison);
      return;
    }
    const target = next.target;
    if (target === 'cave-entry') {
      close();
      destinations.openCave();
      return;
    }
    const node = find(target);
    if (node.closest('[hidden]')) return;
    close();
    const book = node.closest<HTMLElement>('.book');
    focusAt(book && node.matches(':disabled') ? book : node);
  });

  function update(s: G.GameState) {
    const next = forecast(s);
    if (!scroll.hidden) updateReturn(s, next);
    const d = s.duel;
    // 패배 직후 곧바로 강화했다면 새 승리 예측과 지난 패배가 한 줄에 섞이지 않게 한다.
    if (d || (last && (performance.now() >= last.until || (!last.event.won && next.outcome === 'win')))) last = null;
    const auto = G.autoDuelUnlocked(s) && s.autoDuel;
    const result = last ? duelResult(s, last.event, next) : '';
    write(hint, result || (!d && !G.autoDuelUnlocked(s) ? duelHint(next) : ''));
    hint.classList.toggle('result', !!result);
    // 틱마다 바뀌는 체력은 실시간 낭독 영역 밖에 둔다. 반복전·대회는 줄을 늘리지 않는다.
    battle.hidden = !d || stageVisible || d.repeat || !!d.tour || (auto && !manual);
    if (d && !battle.hidden) {
      const hp = (left: number, max: number) => `${hpPercent(left, max)}%`;
      const myHp = hp(d.heroHp, G.heroStats(s).hp);
      const foeHp = hp(d.foeHp, G.duelFoeStats(d).hp);
      const health = find('battle-health');
      health.style.setProperty('--hero-hp', myHp);
      health.style.setProperty('--foe-hp', foeHp);
      write(health, `나 ${myHp} · ${G.foeShortName(d.foe)} ${foeHp}`);
    }
    const energy = s.ascended ? '영력' : '내공';
    write(find('training-funds'), `${energy} ${formatNumber(s.qi)} · 초당 +${formatNumber(G.qiRate(s))}`);
    return next;
  }

  return {
    update,
    get returning() { return !scroll.hidden; },
    open() {
      scroll.hidden = false;
      body.scrollTop = 0;
      focusReturn = true;
      manual = false;
      last = null;
      updateReturn(getState());
    },
    reset() {
      close();
      manual = false;
      last = null;
    },
    challenge() {
      const events = G.challenge(getState());
      if (events.length) manual = true;
      return events;
    },
    finish(event: DuelEnd) {
      if (manual && !event.repeat && scroll.hidden) last = { event, until: performance.now() + 6500 };
      manual = false;
    },
  };
}
