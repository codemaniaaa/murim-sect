import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber, formatSpeed } from '../core/format';
import { showOpponent } from './encounters';
import { arenaFile, arenaFor, lastStand, showdownFile } from '../stage/arena';
import { masterFor } from '../stage/challengers';
import { windFor } from '../stage/entrance';
import { prefersCalm } from '../timing';
import { FIRST_VICTORY_BEAT_MS, VICTORY_BEAT_MS } from '../resonance';
import { boutAdvice, fameGoal, hpPercent, rankRoad, resultText } from './duel-view';
import type { Forecast } from './next-action';
import './duel-book.css';

export const duelStamp = `
  <div class="duel-stamp" data-id="duel-stamp" hidden aria-hidden="true">
    <b data-id="verdict"></b>
    <div>
      <em data-id="verdict-arena" hidden></em>
      <strong data-id="verdict-name"></strong>
      <span data-id="verdict-detail"></span>
      <small data-id="verdict-goal"></small>
    </div>
  </div>`;

export const road = `
  <button type="button" class="rank-road" data-id="rank-road">
    <span class="road-landscape" data-id="road-landscape" aria-hidden="true"></span>
    <span class="road-head"><strong data-id="road-name"></strong><span data-id="road-count"></span></span>
    <span class="road-path" data-id="road-path" aria-hidden="true"></span>
    <span class="road-foot"><span data-id="road-next"></span><b data-id="road-open"></b></span>
  </button>`;

export const duelBook = `
  <div class="duel-book">
    <div class="bout-portrait" data-id="bout-portrait" tabindex="-1">
      <img data-id="next-foe-img" alt="" />
      <div class="bout-title">
        <b data-id="master-name" class="master-name" hidden></b>
        <small data-id="next-foe-tag"></small>
        <strong data-id="foe-name"></strong>
        <span data-id="bout-prize"></span>
      </div>
    </div>
    <div class="bout-arena" data-id="bout-arena" hidden>
      <small data-id="arena-tag">결전지</small><strong data-id="arena-name"></strong>
    </div>
    <div class="bout-forecast" data-id="bout-forecast">
      <div><b data-id="forecast"></b><span data-id="bout-advice"></span></div>
      <button type="button" data-id="bout-open" hidden>강화 보기</button>
    </div>
    <table class="bout-stats" aria-label="비무 능력 비교">
      <thead><tr><th scope="col">나</th><th scope="col">능력</th><th scope="col">상대</th></tr></thead>
      <tbody>${[['atk','공격'],['spd','속도'],['hp','체력']].map(([id,label]) =>
        `<tr><td data-id="my-${id}"></td><th scope="row">${label}</th><td data-id="foe-${id}"></td></tr>`).join('')}</tbody>
    </table>
    <div class="bout-last" data-id="bout-last" hidden>
      <span>직전 비무</span><strong data-id="last-name"></strong><span data-id="last-prize"></span>
    </div>
    <button type="button" data-id="people-open" class="people-open" hidden></button>
  </div>`;

type Find = (id: string) => HTMLElement;
type Write = (node: HTMLElement, text: string) => void;

/** 화면에서 본 가장 최근 정규 비무만 기억한다. 반복전·폐관·대회는 다음 상대의 결과를 바꾸지 않는다. */
export function createDuelBook(find: Find, write: Write, state: () => G.GameState, openDuel: () => void) {
  let last: Extract<G.GameEvent, { type: 'duelEnd' }> | null = null;
  let until = 0;
  let entered = false;
  let roadKey = '';
  let portrait = -1;
  const stamp = find('duel-stamp');
  const action = find('bout-open');
  const panel = find('bout-forecast');
  const path = find('road-path');
  const stop = () => { stamp.hidden = true; until = 0; };
  const reset = () => {
    stop();
    last = null;
    find('bout-last').hidden = true;
    roadKey = '';
  };
  const go = (id: B.SkillId) => {
    const buy = find(`buy-${id}`);
    const target = buy.matches(':disabled') ? find(`card-${id}`) : buy;
    if (target.closest('[hidden]')) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
  };
  find('rank-road').addEventListener('click', () => {
    if (G.duelUnlocked(state())) openDuel();
    else go('mentalArt');
  });
  find('practice-link').addEventListener('click', () => go('mentalArt'));
  action.addEventListener('click', () => {
    if (action.hidden) return;
    const id = action.dataset.skill as B.SkillId | undefined;
    if (id) return go(id);
    // 이길 수 있을 때에도 여기서는 실제 도전 단추까지 이동만 한다.
    const challenge = find('challenge');
    if (challenge.matches(':disabled') || challenge.closest('[hidden]')) return;
    challenge.focus({ preventScroll: true });
    challenge.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
  });

  function event(e: G.GameEvent, at: number) {
    if (e.type === 'rebirth' || e.type === 'tribulation' || e.type === 'ascend') return reset();
    if (e.type === 'duelStart' || e.type === 'tourStart' || e.type === 'breakthrough') return stop();
    if (e.type !== 'duelEnd') return;
    const text = resultText(e);
    if (!text) return;
    last = e;
    until = at + 2600;
    write(find('verdict'), text.seal);
    write(find('verdict-name'), text.name);
    write(find('verdict-detail'), text.detail);
    write(find('verdict-goal'), e.won ? fameGoal(state()) : '');
    find('bout-last').dataset.outcome = e.reason;
    stamp.dataset.outcome = e.reason;
    const arena = e.won && arenaFor(e.foe);
    const caption = find('verdict-arena');
    caption.hidden = !arena;
    stamp.classList.toggle('rival-win', !!arena);
    if (arena) {
      write(caption, arena.name);
      const file = new URL(`${import.meta.env.BASE_URL}assets/${showdownFile(arena)}`, document.baseURI);
      stamp.style.setProperty('--rival-paint', `url("${file}")`);
      stamp.style.setProperty('--rival-color', arena.color);
    } else {
      stamp.style.removeProperty('--rival-paint');
      stamp.style.removeProperty('--rival-color');
    }
    stamp.style.setProperty('--victory-beat', `${e.firstVictory ? FIRST_VICTORY_BEAT_MS : VICTORY_BEAT_MS}ms`);
    stamp.hidden = false;
    if (!prefersCalm()) stamp.animate?.([
      { opacity: 0, transform: 'translateY(-0.25em) scale(1.07)' },
      { opacity: 1, transform: 'translateY(0) scale(0.99)', offset: 0.7 },
      { opacity: 1, transform: 'none' },
    ], { duration: 200, delay: e.firstVictory ? 170 : 90, fill: 'backwards', easing: 'ease-out' });
  }

  function updateRoad(s: G.GameState) {
    if (!entered) return;
    const locked = !G.duelUnlocked(s);
    const key = locked ? `심법${s.skills.mentalArt}` : `${s.ascended}|${s.rank}|${G.foeLimit(s)}`;
    if (key === roadKey) return;
    roadKey = key;
    const art = find('road-landscape');
    const world = s.ascended ? 'immortal' : 'mortal';
    if (art.dataset.world !== world) {
      art.dataset.world = world;
      const file = new URL(`${import.meta.env.BASE_URL}assets/road-${world}.webp`, document.baseURI);
      art.style.backgroundImage = `url("${file}")`;
      find('ledger').style.setProperty('--rank-landscape', `url("${file}")`);
    }
    const { title, marks, reached, detail, won, total } = rankRoad(s);
    write(find('road-name'), locked ? '첫 비무를 향해' : title);
    write(find('road-count'), locked ? `심법 ${s.skills.mentalArt} / ${B.SWORD_UNLOCK_LEVEL}레벨` : `${won} / ${total}명 격파`);
    write(find('road-next'), locked ? `심법 ${B.SWORD_UNLOCK_LEVEL}레벨에 검법과 비무 해금` : detail);
    write(find('road-open'), locked ? '심법 보기' : '비무 보기');
    path.classList.toggle('entry-road', locked);
    if (locked) {
      path.replaceChildren();
      path.style.setProperty('--road', `${100 * s.skills.mentalArt / B.SWORD_UNLOCK_LEVEL}%`);
      return;
    }
    // 간격은 같은 다섯 이정표다. 실제로 꺾은 수를 각 구간 안에서만 보간한다.
    const passed = marks.filter(rank => reached !== null && reached <= rank).length;
    const part = passed && passed < marks.length && reached !== null
      ? (marks[passed - 1] - reached) / (marks[passed - 1] - marks[passed]) : 0;
    path.style.setProperty('--road', `${Math.max(0, passed - 1 + part) / (marks.length - 1) * 100}%`);
    path.innerHTML = marks.map((rank, i) =>
      `<span class="${i < passed ? 'passed' : i === passed ? 'ahead' : ''}">${rank}위</span>`).join('');
  }

  function updatePanel(s: G.GameState, forecast: Forecast, hero: ReturnType<typeof G.heroStats>) {
    if (!entered) return;
    const done = G.allFoesBeaten(s);
    const foe = Math.min(s.rank, G.foeLimit(s) - 1);
    const opponent = G.foeStats(foe);
    const advice = boutAdvice(s, forecast);
    const live = advice.state === 'live';
    const finalStand = live && !!s.duel && !!arenaFor(foe) && lastStand(s.duel.foeHp, opponent.hp);
    find('bout-arena').classList.toggle('last-stand', finalStand);
    write(find('arena-tag'), finalStand ? '최후의 공방' : '결전지');
    if (portrait !== foe) {
      portrait = foe;
      showOpponent(find('next-foe-img') as HTMLImageElement, foe);
      const master = masterFor(foe);
      const badge = find('master-name');
      badge.hidden = !master;
      write(badge, master ? `${master.realm} · ${master.name}` : '');
      const panel = find('bout-portrait');
      panel.classList.toggle('master', !!master);
      if (master) panel.style.setProperty('--master-tint', master.color);
      else panel.style.removeProperty('--master-tint');
      const scene = s.ascended ? 'bout-heaven' : 'bout-court';
      // 외부 CSS의 변수에 넣는 그림은 배포 경로가 상대 경로일 때도 문서 기준으로 해석한다.
      const folder = new URL(`${import.meta.env.BASE_URL}assets/`, document.baseURI);
      panel.style.setProperty('--bout-scene', `url("${new URL(scene + '.webp', folder)}")`);
      const wind = windFor(foe);
      if (wind) panel.style.setProperty('--bout-wind', `url("${new URL(wind.file, folder)}")`);
      else panel.style.removeProperty('--bout-wind');
      const arena = arenaFor(foe);
      const place = find('bout-arena');
      place.hidden = !arena;
      write(find('arena-name'), arena?.name ?? '');
      if (arena) place.style.setProperty('--arena', `url("${new URL(arenaFile(arena), folder)}")`);
      else place.style.removeProperty('--arena');
    }
    const tag = done ? '마지막으로 꺾은 상대' : live ? '겨루는 상대' : '다음 상대';
    write(find('next-foe-tag'), `${tag} · ${s.ascended ? '선방' : '서열'} ${G.foeRank(foe)}위`);
    write(find('foe-name'), G.foeTitle(foe));
    write(find('bout-prize'), done ? '격파 완료' : `승리 시 명성 +${formatNumber(G.fameReward(foe))}`);
    for (const key of ['atk','spd','hp'] as const) {
      const format = key === 'spd' ? formatSpeed : formatNumber;
      const max = Math.max(hero[key], opponent[key]);
      for (const [side, value] of [['my',hero[key]], ['foe',opponent[key]]] as const) {
        const cell = find(`${side}-${key}`);
        write(cell, format(value));
        const size = `${hpPercent(value, max)}%`;
        if (cell.style.getPropertyValue('--stat') !== size) cell.style.setProperty('--stat', size);
      }
    }
    if (panel.dataset.state !== advice.state) panel.dataset.state = advice.state;
    write(find('forecast'), advice.heading);
    write(find('bout-advice'), advice.detail);
    const canVisit = advice.state === 'win' && !s.duel && !(s.autoDuel && G.autoDuelUnlocked(s));
    action.hidden = !advice.target && !canVisit;
    if (advice.target && forecast.training) {
      action.dataset.skill = advice.target;
      write(action, `${forecast.training.name} 보기`);
    } else if (canVisit) {
      delete action.dataset.skill;
      write(action, '도전 보기');
    }
    const result = last && resultText(last);
    const people = find('people-open');
    const seen = G.ALBUM_FOES.filter(id => s.duelMemories[id]).length;
    people.hidden = !seen;
    if (seen) write(people, `인물첩 보기 · ${seen}/${G.ALBUM_FOES.length}`);
    find('bout-last').hidden = !result;
    if (result) {
      write(find('last-name'), `${result.name} ${result.seal}`);
      write(find('last-prize'), result.detail);
    }
  }

  return {
    event, reset, updatePanel, updateRoad,
    // 표지가 걷힌 뒤 열린 책갈피에 필요한 산수화만 받는다.
    enter() { entered = true; },
    update(now: number, s: G.GameState) {
      if (until && (now >= until || s.duel || !find('return').hidden || !find('seclusion').hidden)) stop();
      const foe = G.lastBeaten(s);
      write(find('fame-standing'), foe < 0 ? '' : `${s.ascended ? '선방' : '서열'} ${G.foeRank(foe)}위 격파`);
    },
  };
}
