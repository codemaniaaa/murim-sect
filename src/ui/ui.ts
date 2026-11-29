/**
 * 숫자, 버튼, 패널. 코어의 상태를 읽어 DOM에 그리고, 누른 버튼을 코어의 행동으로 넘긴다.
 */
import * as B from '../core/balance';
import type { SkillId } from '../core/balance';
import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';

const LOG_LIMIT = 9;
const BANNER_SECONDS = 2.6;

type BuyAmount = 1 | 10 | 'max';

const UNLOCK_TEXT: Record<Extract<G.GameEvent, { type: 'unlock' }>['what'], string> = {
  duel: '검법과 비무가 열렸다',
  footwork: '신법이 열렸다',
  bodyGuard: '호체공이 열렸다',
  autoDuel: '비무 자동 진행이 열렸다',
  fortune: '기연이 열렸다',
  sect: '첫 제자가 찾아왔다',
  weapon: '대장간이 섰다',
  halls: '약방과 연무장이 섰다',
  meridian: '경맥 타통이 열렸다',
  escort: '표국이 섰다',
  rebirth: '환골탈태가 열렸다',
  library: '장경각이 섰다',
  seclusion: '폐관실이 섰다',
  contentEnd: '지금까지 만든 범위의 끝에 닿았다',
};

function el<T extends HTMLElement>(root: ParentNode, id: string): T {
  const found = root.querySelector<T>(`[data-id="${id}"]`);
  if (!found) throw new Error(`화면 요소가 없다: ${id}`);
  return found;
}

function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function setHidden(node: HTMLElement, hidden: boolean): void {
  if (node.hidden !== hidden) node.hidden = hidden;
}

function setMeter(node: HTMLElement, ratio: number): void {
  const width = `${Math.round(Math.max(0, Math.min(1, ratio)) * 1000) / 10}%`;
  if (node.style.width !== width) node.style.width = width;
}

function skillCard(id: SkillId): string {
  const def = B.SKILLS[id];
  return `
    <div class="card" data-id="card-${id}" hidden>
      <div class="card-head">
        <span class="card-name">${def.name}</span>
        <span class="card-role" data-id="art-${id}">${def.role}</span>
        <span class="card-level" data-id="level-${id}"></span>
      </div>
      <div class="card-effect" data-id="effect-${id}"></div>
      <div class="card-milestone">
        <div class="meter small"><div class="meter-fill" data-id="msbar-${id}"></div></div>
        <span data-id="ms-${id}"></span>
      </div>
      <button class="buy" data-id="buy-${id}"></button>
    </div>`;
}

function hallCard(id: B.HallId): string {
  const def = B.HALLS[id];
  return `
    <div class="card" data-id="hall-${id}" hidden>
      <div class="card-head"><span class="card-name">${def.name}</span><span class="card-role">${def.role}</span><span class="card-level" data-id="hall-level-${id}"></span></div>
      <div class="card-effect" data-id="hall-effect-${id}"></div>
      <div class="card-milestone"><span data-id="hall-note-${id}"></span></div>
      <button class="buy" data-id="hall-buy-${id}"></button>
    </div>`;
}

function tierCard(tier: B.DiscipleTierDef, index: number): string {
  return `
    <div class="card" data-id="tier-${index}" hidden>
      <div class="card-head">
        <span class="card-name">${tier.name}</span>
        <span class="card-level" data-id="tier-count-${index}"></span>
      </div>
      <div class="card-effect" data-id="tier-effect-${index}"></div>
      <div class="card-milestone"><span data-id="tier-note-${index}"></span></div>
      <button class="buy" data-id="recruit-${index}"></button>
    </div>`;
}

const TEMPLATE = `
  <header class="top">
    <div class="res"><span class="res-label">내공</span><b data-id="qi"></b><span class="res-sub" data-id="rate"></span></div>
    <div class="res" data-id="fame-box" hidden><span class="res-label">명성</span><b data-id="fame"></b></div>
    <div class="res" data-id="silver-box" hidden><span class="res-label">은자</span><b data-id="silver"></b><span class="res-sub" data-id="silver-rate"></span></div>
    <div class="res" data-id="bone-box" hidden><span class="res-label">근골</span><b data-id="bone"></b><span class="res-sub" data-id="bone-mult"></span></div>
    <div class="res grow"><span class="res-label">경지</span><b data-id="realm"></b></div>
    <div class="res-sub" data-id="clock"></div>
    <button class="ghost" data-id="reset">처음부터</button>
  </header>
  <main class="layout">
    <section class="left">
      <div class="stage-wrap">
        <canvas data-id="stage"></canvas>
        <button class="fortune" data-id="fortune" hidden>기연</button>
        <div class="banner" data-id="banner" hidden>
          <div class="banner-title" data-id="banner-title"></div>
          <div class="banner-sub" data-id="banner-sub"></div>
        </div>
      </div>
      <div class="row notice" data-id="seclusion" hidden>
        <div class="notice-body">
          <div class="realm-goal" data-id="seclusion-title"></div>
          <div class="hint" data-id="seclusion-text"></div>
        </div>
        <button data-id="seclusion-close">확인</button>
      </div>
      <div class="row actions">
        <button data-id="breath"></button>
        <button data-id="challenge" hidden></button>
        <label class="toggle" data-id="auto-box" hidden><input type="checkbox" data-id="auto" /> 비무 자동 진행</label>
        <span class="hint" data-id="duel-hint"></span>
      </div>
      <div class="row realm" data-id="realm-row" hidden>
        <div class="realm-goal" data-id="realm-goal"></div>
        <div class="realm-meters">
          <div class="realm-meter"><span>내공</span><div class="meter"><div class="meter-fill" data-id="break-qi-bar"></div></div><span data-id="break-qi"></span></div>
          <div class="realm-meter"><span>명성</span><div class="meter"><div class="meter-fill" data-id="break-fame-bar"></div></div><span data-id="break-fame"></span></div>
        </div>
        <button class="primary" data-id="break"></button>
      </div>
      <div class="row skills-head">
        <span>무공</span>
        <div class="segmented" data-id="amount">
          <button data-amount="1">1레벨씩</button>
          <button data-amount="10">10레벨씩</button>
          <button data-amount="max">최대</button>
        </div>
      </div>
      <div class="skills">${B.SKILL_ORDER.map(skillCard).join('')}</div>
      <div class="row realm" data-id="meridian-row" hidden>
        <div class="realm-goal">경맥</div>
        <div class="chain" data-id="meridian-chain">${B.MERIDIANS.map((name, i) => `<span class="node" data-node="${i}">${name}</span>`).join('')}</div>
        <span class="hint" data-id="meridian-effect"></span>
        <button data-id="meridian-open"></button>
      </div>
      <div class="row realm" data-id="rebirth-row" hidden>
        <div class="realm-goal">환골탈태</div>
        <div class="notice-body">
          <div data-id="rebirth-gain"></div>
          <div class="hint" data-id="rebirth-note"></div>
        </div>
        <button class="primary" data-id="rebirth"></button>
      </div>
      <div data-id="sect" hidden>
        <div class="row skills-head">
          <span>문파 <span class="hint" data-id="sect-mult"></span></span>
          <label class="toggle"><input type="checkbox" data-id="auto-upgrade" /> 대리 강화 (제자가 싼 무공을 대신 올린다)</label>
        </div>
        <div class="skills">
          ${B.DISCIPLE_TIERS.map(tierCard).join('')}
          <div class="card" data-id="weapon-card" hidden>
            <div class="card-head"><span class="card-name">병기</span><span class="card-role">대장간</span><span class="card-level" data-id="weapon-name"></span></div>
            <div class="card-effect" data-id="weapon-effect"></div>
            <div class="card-milestone"><span data-id="weapon-next"></span></div>
            <button class="buy" data-id="forge"></button>
          </div>
          <div class="card" data-id="elixir-card" hidden>
            <div class="card-head"><span class="card-name">영약</span><span class="card-role">약방</span><span class="card-level" data-id="elixir-state"></span></div>
            <div class="card-effect" data-id="elixir-effect"></div>
            <div class="card-milestone"><span data-id="elixir-note"></span></div>
            <button class="buy" data-id="elixir"></button>
          </div>
          ${B.HALL_ORDER.map(hallCard).join('')}
          <div class="card" data-id="library-card" hidden>
            <div class="card-head"><span class="card-name">장경각</span><span class="card-role">비급 해독</span><span class="card-level" data-id="library-count"></span></div>
            <div class="card-effect" data-id="library-effect"></div>
            <div class="card-milestone">
              <div class="meter small" data-id="library-meter"><div class="meter-fill" data-id="library-bar"></div></div>
              <span data-id="library-note"></span>
            </div>
            <button class="buy" data-id="study"></button>
          </div>
        </div>
      </div>
    </section>
    <aside class="right">
      <div class="panel">
        <h2>다음 해금</h2>
        <div class="next-name" data-id="next-name"></div>
        <div class="next-cond" data-id="next-cond"></div>
      </div>
      <div class="panel" data-id="foe-panel" hidden>
        <h2>다음 상대</h2>
        <div class="foe-name" data-id="foe-name"></div>
        <table class="compare">
          <tr><th></th><th>나</th><th>상대</th></tr>
          <tr><td>공격</td><td data-id="my-atk"></td><td data-id="foe-atk"></td></tr>
          <tr><td>속도</td><td data-id="my-spd"></td><td data-id="foe-spd"></td></tr>
          <tr><td>체력</td><td data-id="my-hp"></td><td data-id="foe-hp"></td></tr>
        </table>
        <div class="forecast" data-id="forecast"></div>
      </div>
      <div class="panel">
        <h2>기록</h2>
        <ul class="log" data-id="log"></ul>
      </div>
    </aside>
  </main>`;

export interface UiHandle {
  canvas: HTMLCanvasElement;
  update(): void;
  onEvents(events: G.GameEvent[]): void;
  /** 폐관 수련에서 돌아왔을 때 무엇이 쌓였는지 보여 준다 */
  onSeclusion(report: G.SeclusionReport): void;
}

/** 받침이 있으면 첫째, 없으면 둘째 조사를 붙인다 */
function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}

export function createUi(
  root: HTMLElement,
  getState: () => G.GameState,
  onReset: () => void,
  /** 버튼을 눌러 생긴 사건을 무대에도 알린다 */
  onActionEvents: (events: G.GameEvent[]) => void,
): UiHandle {
  root.innerHTML = TEMPLATE;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => el<T>(root, id);

  let amount: BuyAmount = 1;
  let bannerUntil = 0;
  let resetArmedUntil = 0;
  let rebirthArmedUntil = 0;
  const logLines: string[] = [];
  const pending: G.GameEvent[] = [];

  const act = (events: G.GameEvent[]) => {
    if (events.length === 0) return;
    pending.push(...events);
    onActionEvents(events);
  };

  // ---------------------------------------------------------------- 버튼

  $('breath').addEventListener('click', () => G.boostBreath(getState()));
  $('challenge').addEventListener('click', () => act(G.challenge(getState())));
  $<HTMLInputElement>('auto').addEventListener('change', (e) => {
    G.setAutoDuel(getState(), (e.target as HTMLInputElement).checked);
  });
  $('break').addEventListener('click', () => act(G.breakthrough(getState())));
  for (const id of B.SKILL_ORDER) {
    $(`buy-${id}`).addEventListener('click', () => {
      act(G.buySkill(getState(), id, amount === 'max' ? Infinity : amount));
    });
  }
  $('fortune').addEventListener('click', () => act(G.takeFortune(getState())));
  $<HTMLInputElement>('auto-upgrade').addEventListener('change', (e) => {
    G.setAutoUpgrade(getState(), (e.target as HTMLInputElement).checked);
  });
  B.DISCIPLE_TIERS.forEach((_, tier) => {
    $(`recruit-${tier}`).addEventListener('click', () => {
      act(G.recruit(getState(), tier, amount === 'max' ? Infinity : amount));
    });
  });
  $('forge').addEventListener('click', () => act(G.forgeWeapon(getState())));
  $('elixir').addEventListener('click', () => act(G.takeElixir(getState())));
  $('meridian-open').addEventListener('click', () => act(G.openMeridian(getState())));
  for (const id of B.HALL_ORDER) {
    $(`hall-buy-${id}`).addEventListener('click', () => act(G.upgradeHall(getState(), id)));
  }
  $('study').addEventListener('click', () => act(G.startStudy(getState())));
  $('seclusion-close').addEventListener('click', () => {
    $('seclusion').hidden = true;
  });
  // 환골탈태는 되돌릴 수 없어서 두 번 눌러야 한다
  $('rebirth').addEventListener('click', () => {
    const now = performance.now();
    if (!G.canRebirth(getState())) return;
    if (now < rebirthArmedUntil) {
      rebirthArmedUntil = 0;
      act(G.rebirth(getState()));
    } else {
      rebirthArmedUntil = now + 4000;
    }
  });
  $('amount').addEventListener('click', (e) => {
    const value = (e.target as HTMLElement).dataset.amount;
    if (value === '1') amount = 1;
    else if (value === '10') amount = 10;
    else if (value === 'max') amount = 'max';
  });
  $('reset').addEventListener('click', () => {
    const now = performance.now();
    if (now < resetArmedUntil) {
      resetArmedUntil = 0;
      logLines.length = 0;
      onReset();
    } else {
      resetArmedUntil = now + 3000;
    }
  });

  // ---------------------------------------------------------------- 기록과 알림

  function log(line: string): void {
    if (logLines[0] === line) return;
    logLines.unshift(line);
    if (logLines.length > LOG_LIMIT) logLines.length = LOG_LIMIT;
    $('log').innerHTML = logLines.map((l) => `<li>${l}</li>`).join('');
  }

  function banner(title: string, sub: string): void {
    setText($('banner-title'), title);
    setText($('banner-sub'), sub);
    const node = $('banner');
    node.hidden = false;
    node.classList.remove('show');
    void node.offsetWidth;
    node.classList.add('show');
    bannerUntil = performance.now() + BANNER_SECONDS * 1000;
  }

  /** 배수를 읽기 좋게 적는다. 작을 때는 소수 한 자리, 클 때는 단위를 붙인다 */
  function multText(mult: number): string {
    return mult < 100 ? `${mult.toFixed(1)}배` : `${formatNumber(mult)}배`;
  }

  function foeLabel(foe: number): string {
    return `서열 ${G.foeRank(foe)}위 ${G.foeTitle(foe)}`;
  }

  function handle(events: G.GameEvent[]): void {
    let title = '';
    const subs: string[] = [];
    for (const e of events) {
      if (e.type === 'breakthrough') {
        title = G.stageName(e.stage);
        log(`${G.stageName(e.stage)}에 올랐다. 전체 배수가 ${B.STAGE_MULT}배가 됐다`);
      } else if (e.type === 'unlock') {
        subs.push(UNLOCK_TEXT[e.what]);
        log(UNLOCK_TEXT[e.what]);
        if (!title && e.what === 'duel') title = '검법';
      } else if (e.type === 'milestone') {
        log(`${B.SKILLS[e.skill].name} ${e.level}레벨. 효과가 두 배가 됐다`);
      } else if (e.type === 'fortune') {
        if (e.phase === 'appear') log('기연이 나타났다. 사라지기 전에 누른다');
        else if (e.phase === 'taken') log(`기연을 잡았다. 내공 +${formatNumber(e.qi)}`);
        else log('기연이 사라졌다');
      } else if (e.type === 'tierUnlock') {
        log(`${josa(B.DISCIPLE_TIERS[e.tier].name, '을', '를')} 들일 수 있게 됐다`);
      } else if (e.type === 'hall') {
        log(`${josa(B.HALLS[e.hall].name, '을', '를')} ${e.level}레벨로 올렸다`);
      } else if (e.type === 'elixir') {
        log(`영약을 먹었다. ${formatDuration(B.ELIXIR_DURATION)} 동안 내공 생산이 ${B.ELIXIR_MULT}배다`);
      } else if (e.type === 'meridian') {
        log(`${josa(B.MERIDIANS[e.index], '을', '를')} 뚫었다. 내공 생산이 ${B.MERIDIAN_MULT}배가 됐다`);
      } else if (e.type === 'rebirth') {
        title = '환골탈태';
        subs.push(`근골 +${formatNumber(e.gained)} · 내공 생산 ${multText(1 + B.BONE_BONUS * e.bone)}`);
        log(`환골탈태했다. 근골 +${formatNumber(e.gained)}. 몸을 새로 지어 삼류 초입부터 다시 오른다`);
      } else if (e.type === 'studyStart') {
        log(`${B.MANUALS[e.manual].name} 해독을 시작했다. ${josa(formatDuration(B.MANUALS[e.manual].seconds), '이', '가')} 걸린다`);
      } else if (e.type === 'manual') {
        const m = B.MANUALS[e.manual];
        if (!title) title = m.name;
        subs.push(`${B.SKILLS[m.skill].name}의 효과 ${m.mult}배`);
        log(`${josa(m.name, '을', '를')} 해독했다. ${B.SKILLS[m.skill].name}의 효과가 ${m.mult}배가 됐다`);
      } else if (e.type === 'forge') {
        const w = B.WEAPONS[e.weapon];
        log(`${josa(w.name, '을', '를')} 벼렸다. 공격 배수가 ${w.mult}배가 됐다`);
      } else if (e.type === 'duelEnd' && !e.repeat) {
        if (e.won) log(`${josa(foeLabel(e.foe), '을', '를')} 꺾었다. 명성 +${formatNumber(e.fame)}`);
        else if (e.reason === 'defeated') log(`${foeLabel(e.foe)}에게 졌다. 먼저 쓰러졌다`);
        else log(`${foeLabel(e.foe)}에게 졌다. 제한 시간 안에 쓰러뜨리지 못했다`);
      }
    }
    if (title) banner(title, subs.join(' · '));
  }

  // ---------------------------------------------------------------- 다음 해금

  function nextUnlock(s: G.GameState): { name: string; cond: string } {
    if (!G.duelUnlocked(s)) {
      return {
        name: '검법과 비무',
        cond: `심법이 ${B.SWORD_UNLOCK_LEVEL}레벨에 이르면 열린다. 지금 ${s.skills.mentalArt}레벨`,
      };
    }
    // 한 번 열린 기능은 닫히지 않으므로 지금 경지가 아니라 올라 본 가장 높은 경지를 본다
    const peak = s.peak;
    if (peak < B.STAGE_FOOTWORK) return { name: '신법', cond: `${G.stageName(B.STAGE_FOOTWORK)}에 오르면 열린다` };
    if (peak < B.STAGE_BODYGUARD) return { name: '호체공', cond: `${G.stageName(B.STAGE_BODYGUARD)}에 오르면 열린다` };
    if (peak < B.STAGE_AUTO_DUEL) {
      return { name: '비무 자동 진행', cond: `${G.stageName(B.STAGE_AUTO_DUEL)}에 오르면 열린다` };
    }
    if (peak < B.STAGE_FORTUNE) return { name: '기연', cond: `${G.stageName(B.STAGE_FORTUNE)}에 오르면 열린다` };
    if (peak < B.STAGE_SECT) {
      return { name: '첫 제자와 은자', cond: `${G.stageName(B.STAGE_SECT)}에 오르면 제자가 찾아온다` };
    }
    if (peak < B.STAGE_WEAPON) return { name: '병기', cond: `${G.stageName(B.STAGE_WEAPON)}에 오르면 대장간이 선다` };
    if (peak < B.STAGE_HALLS) {
      return { name: '약방과 연무장', cond: `${G.stageName(B.STAGE_HALLS)}에 오르면 전각 둘이 선다` };
    }
    if (peak < B.STAGE_MERIDIAN) return { name: '경맥 타통', cond: `${G.stageName(B.STAGE_MERIDIAN)}에 오르면 열린다` };
    if (peak < B.STAGE_ESCORT) return { name: '표국', cond: `${G.stageName(B.STAGE_ESCORT)}에 오르면 선다` };
    if (peak < B.STAGE_REBIRTH) {
      return { name: '환골탈태', cond: `${G.stageName(B.STAGE_REBIRTH)}에 오르면 열린다. 몸을 새로 지어 근골을 얻는다` };
    }
    const wall = '초절정의 벽은 한 생으로 넘기 어렵다. 환골탈태로 근골을 쌓으며 오른다';
    if (peak < B.STAGE_LIBRARY) return { name: '장경각', cond: `${G.stageName(B.STAGE_LIBRARY)}에 오르면 선다. ${wall}` };
    if (peak < B.STAGE_SECLUSION) return { name: '폐관실', cond: `${G.stageName(B.STAGE_SECLUSION)}에 오르면 선다. ${wall}` };
    return { name: '여기까지 만들었다', cond: '화경과 비동 탐험은 다음 작업에서 이어진다' };
  }

  // ---------------------------------------------------------------- 그리기

  function updateSkill(s: G.GameState, id: SkillId): void {
    const level = s.skills[id];
    const card = $(`card-${id}`);
    setHidden(card, level <= 0);
    if (level <= 0) return;

    setText($(`level-${id}`), `${level}레벨`);
    // 비급을 해독했으면 역할 대신 그 이름을 무공 이름 옆에 적는다
    const art = G.artName(s, id);
    setText($(`art-${id}`), art ?? B.SKILLS[id].role);
    const hero = G.heroStats(s);
    const effect =
      id === 'mentalArt'
        ? `초당 내공 ${formatNumber(B.QI_PER_LEVEL * G.skillEffect(level) * G.manualMult(s, id) * G.realmMult(s.stage))}`
        : id === 'swordArt'
          ? `공격 ${formatNumber(hero.atk)}`
          : id === 'footwork'
            ? `속도 ${hero.spd.toFixed(2)}`
            : `체력 ${formatNumber(hero.hp)}`;
    setText($(`effect-${id}`), effect);

    const next = G.nextMilestone(level);
    if (next === null) {
      setText($(`ms-${id}`), '');
      setMeter($(`msbar-${id}`), 1);
    } else {
      const index = B.MILESTONES.indexOf(next);
      const prev = index > 0 ? B.MILESTONES[index - 1] : 0;
      setText($(`ms-${id}`), `${next}레벨에 효과 2배`);
      setMeter($(`msbar-${id}`), (level - prev) / (next - prev));
    }

    const limit = amount === 'max' ? Infinity : amount;
    const { count, cost } = G.affordableLevels(s, id, limit);
    const button = $<HTMLButtonElement>(`buy-${id}`);
    if (count > 0) {
      setText(button, count > 1 ? `강화 +${count} · ${formatNumber(cost)}` : `강화 · ${formatNumber(cost)}`);
      button.disabled = false;
    } else {
      setText(button, `강화 · ${formatNumber(G.skillCost(id, level))}`);
      button.disabled = true;
    }
  }

  function updateDuel(s: G.GameState): void {
    const unlocked = G.duelUnlocked(s);
    setHidden($('fame-box'), !unlocked);
    setHidden($('realm-row'), !unlocked);
    setHidden($('foe-panel'), !unlocked);
    setHidden($('challenge'), !unlocked);
    setHidden($('auto-box'), !G.autoDuelUnlocked(s));
    if (!unlocked) {
      setText($('duel-hint'), '');
      return;
    }

    const done = G.allFoesBeaten(s);
    // 패널은 늘 다음에 도전할 상대를 보여 준다. 지금 겨루는 상대는 무대에 보인다
    const foe = Math.min(s.rank, B.FOE_COUNT - 1);
    const challenge = $<HTMLButtonElement>('challenge');
    setText(challenge, done ? '상대를 모두 꺾었다' : `도전: 서열 ${G.foeRank(s.rank)}위`);
    challenge.disabled = done || s.duel !== null;
    $<HTMLInputElement>('auto').checked = s.autoDuel;

    let hint = '';
    if (s.duel) hint = `${josa(foeLabel(s.duel.foe), '과', '와')} ${s.duel.repeat ? '다시 겨루는 중' : '겨루는 중'}`;
    else if (!G.autoDuelUnlocked(s)) hint = '도전을 눌러 다음 상대와 겨룬다';
    setText($('duel-hint'), hint);

    const kind = B.FOE_KINDS[G.foeKind(foe)];
    setText($('foe-name'), done ? '지금까지 만든 상대를 모두 꺾었다' : `${foeLabel(foe)} · ${kind.label}`);
    const hero = G.heroStats(s);
    const f = G.foeStats(foe);
    setText($('my-atk'), formatNumber(hero.atk));
    setText($('my-spd'), hero.spd.toFixed(2));
    setText($('my-hp'), formatNumber(hero.hp));
    setText($('foe-atk'), formatNumber(f.atk));
    setText($('foe-spd'), f.spd.toFixed(2));
    setText($('foe-hp'), formatNumber(f.hp));

    const node = $('forecast');
    if (done) {
      setText(node, '');
    } else {
      const outcome = G.forecast(s, s.rank);
      const text =
        outcome === 'win'
          ? '지금 겨루면 이긴다'
          : outcome === 'defeated'
            ? G.autoDuelUnlocked(s) || s.skills.bodyGuard > 0
              ? '지금 겨루면 먼저 쓰러진다. 호체공으로 버티거나 검법과 신법으로 빨리 끝낸다'
              : '지금 겨루면 먼저 쓰러진다. 검법을 더 올린다'
            : '제한 시간 안에 쓰러뜨리지 못한다. 검법과 신법을 올린다';
      setText(node, text);
      node.classList.toggle('good', outcome === 'win');
    }
  }

  function updateSect(s: G.GameState): void {
    const unlocked = G.sectUnlocked(s);
    setHidden($('sect'), !unlocked);
    setHidden($('silver-box'), !unlocked);
    if (!unlocked) return;

    setText($('silver'), formatNumber(s.silver));
    setText($('silver-rate'), `초당 +${formatNumber(G.silverRate(s))}`);
    setText($('sect-mult'), `제자 ${G.totalDisciples(s)}명 · 내공 생산 ${G.sectMult(s).toFixed(2)}배`);
    $<HTMLInputElement>('auto-upgrade').checked = s.autoUpgrade;

    const limit = amount === 'max' ? Infinity : amount;
    B.DISCIPLE_TIERS.forEach((tier, index) => {
      const open = G.tierUnlocked(s, index);
      // 열린 계층과 바로 다음 계층만 보여 준다
      const visible = open || G.tierUnlocked(s, index - 1);
      setHidden($(`tier-${index}`), !visible);
      if (!visible) return;
      const have = s.disciples[index];
      setText($(`tier-count-${index}`), `${have}명`);
      setText($(`tier-effect-${index}`), `한 명당 초당 은자 ${formatNumber(tier.income)}`);
      const button = $<HTMLButtonElement>(`recruit-${index}`);
      if (!open) {
        const below = B.DISCIPLE_TIERS[index - 1];
        setText($(`tier-note-${index}`), `${below.name} ${tier.unlockAt}명이 모이면 열린다`);
        setText(button, '잠김');
        button.disabled = true;
        return;
      }
      setText($(`tier-note-${index}`), `한 명당 내공 생산 +${Math.round(tier.bonus * 100)}%`);
      const { count, cost } = G.affordableDisciples(s, index, limit);
      if (count > 0) {
        setText(button, count > 1 ? `영입 +${count} · 은자 ${formatNumber(cost)}` : `영입 · 은자 ${formatNumber(cost)}`);
        button.disabled = false;
      } else {
        setText(button, `영입 · 은자 ${formatNumber(G.discipleCost(index, have))}`);
        button.disabled = true;
      }
    });

    const weaponOpen = G.weaponUnlocked(s);
    setHidden($('weapon-card'), !weaponOpen);
    if (weaponOpen) {
      const current = B.WEAPONS[s.weapon];
      const next = G.nextWeapon(s);
      setText($('weapon-name'), current.name);
      setText($('weapon-effect'), `공격 ${current.mult}배`);
      const forge = $<HTMLButtonElement>('forge');
      if (next) {
        setText($('weapon-next'), `다음: ${next.name} (공격 ${next.mult}배)`);
        setText(forge, `벼리기 · 은자 ${formatNumber(next.cost)}`);
        forge.disabled = !G.canForge(s);
      } else {
        setText($('weapon-next'), '가장 높은 등급이다');
        setText(forge, '벼리기');
        forge.disabled = true;
      }
    }
  }

  function updateHalls(s: G.GameState): void {
    const elixirOpen = G.elixirUnlocked(s);
    setHidden($('elixir-card'), !elixirOpen);
    if (elixirOpen) {
      const active = G.elixirActive(s);
      setText($('elixir-state'), active ? '복용 중' : '');
      setText($('elixir-effect'), `내공 생산 ${B.ELIXIR_MULT}배`);
      setText($('elixir-note'), active ? `남은 시간 ${formatDuration(s.elixir)}` : `${formatDuration(B.ELIXIR_DURATION)} 동안 이어진다`);
      const button = $<HTMLButtonElement>('elixir');
      setText(button, `복용 · 은자 ${formatNumber(B.ELIXIR_COST)}`);
      button.disabled = !G.canTakeElixir(s);
    }

    for (const id of B.HALL_ORDER) {
      const open = G.hallUnlocked(s, id);
      setHidden($(`hall-${id}`), !open);
      if (!open) continue;
      const level = s.halls[id];
      setText($(`hall-level-${id}`), `${level}레벨`);
      if (id === 'trainingGround') {
        setText($(`hall-effect-${id}`), `제자의 은자 수입 ${G.trainingMult(s).toFixed(2)}배`);
        setText($(`hall-note-${id}`), `레벨마다 +${Math.round(B.TRAINING_BONUS_PER_LEVEL * 100)}%`);
      } else if (id === 'seclusionRoom') {
        setText($(`hall-effect-${id}`), `깊은 폐관의 내공 +${Math.round(G.seclusionBonus(s) * 100)}%`);
        setText(
          $(`hall-note-${id}`),
          `자리를 비운 지 ${josa(formatDuration(B.SECLUSION_DEEP_AFTER), '이', '가')} 지난 뒤부터 · 레벨마다 +${Math.round(B.SECLUSION_BONUS_PER_LEVEL * 100)}%`,
        );
      } else {
        setText($(`hall-effect-${id}`), `초당 은자 ${formatNumber(G.escortIncome(s))}`);
        setText($(`hall-note-${id}`), `레벨마다 초당 은자 +${formatNumber(B.ESCORT_INCOME_PER_LEVEL)}`);
      }
      const button = $<HTMLButtonElement>(`hall-buy-${id}`);
      setText(button, `증축 · 은자 ${formatNumber(G.hallCost(id, level))}`);
      button.disabled = !G.canUpgradeHall(s, id);
    }
  }

  function updateLibrary(s: G.GameState): void {
    const open = G.libraryUnlocked(s);
    setHidden($('library-card'), !open);
    if (!open) return;
    setText($('library-count'), `${s.manuals}/${B.MANUALS.length}권`);
    const next = G.nextManual(s);
    const button = $<HTMLButtonElement>('study');
    if (!next) {
      setText($('library-effect'), '비급을 모두 해독했다');
      setText($('library-note'), '');
      setHidden($('library-meter'), true);
      setText(button, '해독');
      button.disabled = true;
      return;
    }
    setText($('library-effect'), `${next.name} · ${B.SKILLS[next.skill].name}의 효과 ${next.mult}배`);
    setHidden($('library-meter'), !s.studying);
    if (s.studying) {
      setMeter($('library-bar'), 1 - s.studyLeft / next.seconds);
      setText($('library-note'), `남은 시간 ${formatDuration(s.studyLeft)}`);
      setText(button, '해독하는 중');
      button.disabled = true;
    } else {
      setText($('library-note'), `해독에 ${formatDuration(next.seconds)}. 자리를 비워도 이어진다`);
      setText(button, `해독 · 은자 ${formatNumber(next.cost)}`);
      button.disabled = !G.canStudy(s);
    }
  }

  function updateRebirth(s: G.GameState, now: number): void {
    const open = G.rebirthUnlocked(s);
    setHidden($('rebirth-row'), !open);
    setHidden($('bone-box'), !open);
    if (!open) return;
    setText($('bone'), formatNumber(s.bone));
    setText($('bone-mult'), `내공 생산 ${multText(G.boneMult(s))}`);

    const button = $<HTMLButtonElement>('rebirth');
    const gain = G.rebirthGain(s);
    const can = G.canRebirth(s);
    if (s.stage < B.STAGE_REBIRTH) {
      setText($('rebirth-gain'), `${G.stageName(B.STAGE_REBIRTH)}에 다시 오르면 할 수 있다`);
    } else if (gain < 1) {
      setText($('rebirth-gain'), '아직 얻을 근골이 없다. 내공을 더 쌓는다');
    } else {
      setText($('rebirth-gain'), `지금 하면 근골 +${formatNumber(gain)} · 내공 생산 ${multText(G.boneMult(s))} → ${multText(G.boneMultAfter(s))}`);
    }
    setText($('rebirth-note'), '내공, 무공, 경지, 경맥, 서열이 처음으로 돌아간다. 문파와 병기, 비급은 남는다');
    const armed = can && now < rebirthArmedUntil;
    setText(button, armed ? '한 번 더 누르면 환골탈태' : '환골탈태');
    button.disabled = !can;
    button.classList.toggle('ready', armed);
  }

  function updateMeridian(s: G.GameState): void {
    const open = G.meridianUnlocked(s);
    setHidden($('meridian-row'), !open);
    if (!open) return;
    for (const node of $('meridian-chain').querySelectorAll<HTMLElement>('.node')) {
      const index = Number(node.dataset.node);
      node.classList.toggle('open', index < s.meridians);
      node.classList.toggle('next', index === s.meridians);
    }
    setText($('meridian-effect'), `내공 생산 ${G.meridianMult(s).toFixed(2)}배`);
    const cost = G.meridianCost(s);
    const button = $<HTMLButtonElement>('meridian-open');
    if (cost === null) {
      setText(button, '모두 뚫었다');
      button.disabled = true;
    } else {
      setText(button, `${B.MERIDIANS[s.meridians]} 타통 · ${formatNumber(cost)}`);
      button.disabled = !G.canOpenMeridian(s);
    }
  }

  function updateFortune(s: G.GameState): void {
    const node = $('fortune');
    const show = G.fortuneUnlocked(s) && s.fortuneActive;
    setHidden(node, !show);
    if (!show) return;
    // 자리는 코어가 정한 값 하나에서 가로와 세로를 뽑는다
    const left = `${10 + s.fortuneSpot * 72}%`;
    const top = `${12 + ((s.fortuneSpot * 7) % 1) * 38}%`;
    if (node.style.left !== left) node.style.left = left;
    if (node.style.top !== top) node.style.top = top;
    setText(node, `기연 ${Math.ceil(s.fortuneTimer)}`);
  }

  function updateRealm(s: G.GameState): void {
    setText($('realm'), G.stageName(s.stage));
    const req = G.breakRequirement(s.stage);
    const button = $<HTMLButtonElement>('break');
    if (!req) {
      setText($('realm-goal'), '지금까지 만든 마지막 경지다');
      setText($('break-qi'), '');
      setText($('break-fame'), '');
      setMeter($('break-qi-bar'), 1);
      setMeter($('break-fame-bar'), 1);
      setText(button, '돌파');
      button.disabled = true;
      button.classList.remove('ready');
      return;
    }
    setText($('realm-goal'), `다음 경지: ${G.stageName(s.stage + 1)}`);
    setText($('break-qi'), `${formatNumber(Math.min(s.qi, req.qi))} / ${formatNumber(req.qi)}`);
    setText($('break-fame'), `${formatNumber(Math.min(s.fame, req.fame))} / ${formatNumber(req.fame)}`);
    setMeter($('break-qi-bar'), s.qi / req.qi);
    setMeter($('break-fame-bar'), s.fame / req.fame);
    setText(button, '돌파');
    const ready = G.canBreakthrough(s);
    button.disabled = !ready;
    button.classList.toggle('ready', ready);
  }

  function update(): void {
    if (pending.length > 0) handle(pending.splice(0));
    const s = getState();
    const now = performance.now();

    setText($('qi'), formatNumber(s.qi));
    setText($('rate'), `초당 +${formatNumber(G.qiRate(s))}`);
    setText($('fame'), formatNumber(s.fame));
    setText($('clock'), s.rebirths > 0 ? `플레이 ${formatDuration(s.time)} · 이번 생 ${formatDuration(s.lifeTime)}` : `플레이 ${formatDuration(s.time)}`);

    const breath = $('breath');
    setText(breath, G.breathActive(s) ? `호흡 가속 중 · ${Math.ceil(s.breath)}초` : `호흡 가속 (${B.BREATH_DURATION}초 동안 내공 ${B.BREATH_MULT}배)`);
    breath.classList.toggle('active', G.breathActive(s));

    for (const id of B.SKILL_ORDER) updateSkill(s, id);
    updateDuel(s);
    updateRealm(s);
    updateSect(s);
    updateHalls(s);
    updateLibrary(s);
    updateRebirth(s, now);
    updateMeridian(s);
    updateFortune(s);

    for (const button of $('amount').querySelectorAll<HTMLButtonElement>('button')) {
      button.classList.toggle('on', button.dataset.amount === String(amount));
    }

    const next = nextUnlock(s);
    setText($('next-name'), next.name);
    setText($('next-cond'), next.cond);

    setText($('reset'), now < resetArmedUntil ? '한 번 더 누르면 지운다' : '처음부터');
    if (bannerUntil > 0 && now > bannerUntil) {
      $('banner').hidden = true;
      bannerUntil = 0;
    }
  }

  return {
    canvas: $<HTMLCanvasElement>('stage'),
    update,
    onEvents(events) {
      if (events.length > 0) pending.push(...events);
    },
    onSeclusion(report) {
      const parts = [`내공 +${formatNumber(report.qi)}`];
      if (report.bonusQi > 0) parts.push(`그 가운데 폐관실의 덤 +${formatNumber(report.bonusQi)}`);
      if (report.silver > 0) parts.push(`은자 +${formatNumber(report.silver)}`);
      if (report.foes > 0) parts.push(`꺾은 상대 ${report.foes}명`);
      if (report.manuals > 0) parts.push(`해독한 비급 ${report.manuals}권`);
      setText($('seclusion-title'), `폐관 수련 ${formatDuration(report.seconds)}`);
      setText($('seclusion-text'), parts.join(' · '));
      $('seclusion').hidden = false;
      log(`폐관 수련 ${josa(formatDuration(report.seconds), '을', '를')} 마쳤다. 내공 +${formatNumber(report.qi)}`);
    },
  };
}
