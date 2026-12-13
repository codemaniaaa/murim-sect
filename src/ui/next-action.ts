import * as B from '../core/balance';
import * as G from '../core/game';
import { formatMultiplier, formatNumber } from '../core/format';
import { needsExpedition } from './sect-progress';
import { springSource } from './sect-journey';

export interface Training {
  id: B.SkillId;
  name: string;
  levels: number;
  target: number;
  cost: number;
}

export interface Forecast {
  outcome: G.DuelOutcome | null;
  training: Training | null;
  bout: ReturnType<typeof G.forecastBout> | null;
}

/** 한 무공을 열 번 이내로 올려 이길 수 있는 길 중 비용이 가장 낮은 것. 잠긴 무공과 복합 강화는 추측하지 않는다. */
function winningTraining(s: G.GameState): Training | null {
  const trial = { ...s, skills: { ...s.skills } };
  let best: Training | null = null;
  for (const id of B.SKILL_ORDER) {
    if (id === 'mentalArt' || s.skills[id] === 0) continue;
    let cost = 0;
    for (let levels = 1; levels <= 10; levels++) {
      cost += G.skillCost(id, trial.skills[id]);
      if (!Number.isFinite(cost) || (best && cost >= best.cost)) break;
      trial.skills[id]++;
      if (G.canBeat(trial, s.rank)) {
        const name = s.ascended ? B.IMMORTAL_ARTS[id] : B.SKILLS[id].name;
        best = { id, name, levels, target: trial.skills[id], cost };
        break;
      }
    }
    trial.skills[id] = s.skills[id];
  }
  return best;
}

/** 생산량·잔액·남은 체력만 변하는 동안에는 비무를 다시 계산하지 않는다. */
export function createForecast() {
  const empty: Forecast = { outcome: null, training: null, bout: null };
  let key = '';
  let last = empty;
  return (s: G.GameState): Forecast => {
    if (!G.duelUnlocked(s) || G.allFoesBeaten(s)) {
      key = '';
      return empty;
    }
    const hero = G.heroStats(s);
    const delegated = G.sectUnlocked(s) && s.autoUpgrade;
    const next = [s.rank, s.stage, hero.atk, hero.spd, hero.hp, s.autoUlt && G.ultReady(s),
      s.skills.swordArt, s.skills.footwork, s.skills.bodyGuard, delegated].join('|');
    if (key !== next) {
      key = next;
      const bout = G.forecastBout(s, s.rank);
      const outcome = bout.outcome;
      last = { outcome, bout, training: outcome === 'win' || delegated ? null : winningTraining(s) };
    }
    return last;
  };
}

export type Comparison = 'rebirth' | 'summit' | 'kalpa';

export interface Advice {
  text: string;
  action?: { target: string; label: string; comparison?: Comparison };
}

/** 책갈피의 붉은 점과 족자에서 같은 배수를 기준으로 비교할 기회를 알린다. */
export function canCompareRebirth(s: G.GameState): boolean {
  return G.canRebirth(s) && G.boneMultAfter(s) >= 2 * G.boneMult(s);
}

export function canCompareKalpa(s: G.GameState): boolean {
  return !G.sealed(s, 'sbone') && !(s.autoKalpa && G.autoKalpaUnlocked(s)) &&
    G.canTribulate(s) && G.sboneMultAfter(s) >= 2 * G.sboneMult(s);
}

function compare(comparison: Comparison, label: string, text: string): Advice {
  return { text, action: { target: `${comparison}-row`, label, comparison } };
}

/** 족자의 수확은 폐관 당시 기록이고, 다음 한 수는 지금 진행을 기준으로 정한다. */
export function returnAdvice(s: G.GameState, { outcome, training }: Forecast): Advice | null {
  if (G.canAscend(s)) {
    return compare('summit', '등선 비교', `등선의 문이 열렸다\n얻는 영근 ${G.rootFor(s.bone)}`);
  }
  if (needsExpedition(s)) {
    const missing = G.exploreDisciples(s) - G.totalDisciples(s);
    const reason = missing > 0 ? `파견에 제자 ${missing}명 부족` : '연단로에 영천수 부족';
    return { text: `${reason}\n${springSource(s)}`, action: { target: 'cave-entry', label: '비동 보기' } };
  }
  const req = G.breakRequirement(s.stage);
  if (!req) return null;
  const autoBreak = s.autoBreak && G.automationUnlocked(s);
  if (G.canBreakthrough(s)) {
    if (autoBreak) return null;
    const climb = G.returnClimb(s);
    if (climb && climb.to - climb.from >= 2) {
      return {
        text: `${G.stageName(climb.to)}까지 ${climb.to - climb.from}단계 돌파 가능\n필요 내공 ${formatNumber(climb.cost)}`,
        action: { target: 'climb', label: '연속 돌파 보기' },
      };
    }
    return { text: `${G.stageName(s.stage + 1)} 돌파 준비 완료`, action: { target: 'break', label: '돌파 보기' } };
  }
  const energy = s.ascended ? '영력' : '내공';
  if (s.fame >= req.fame) {
    // 한 번의 호흡으로 닿을 거리이거나 진행 중인 대회가 있으면 현재 수련을 먼저 보여 준다.
    const breath = G.qiRate(s) * (G.breathActive(s) ? 1 : B.BREATH_MULT) * B.BREATH_DURATION;
    if (req.qi - s.qi > breath && !G.tourActive(s) && !G.trueSummitReached(s)) {
      if (canCompareRebirth(s)) {
        return compare('rebirth', '환골탈태 비교', `근골 배수\n${formatMultiplier(G.boneMult(s))} → ${formatMultiplier(G.boneMultAfter(s))}`);
      }
      if (canCompareKalpa(s)) {
        return compare('kalpa', '천겁 비교', `선골 배수\n${formatMultiplier(G.sboneMult(s))} → ${formatMultiplier(G.sboneMultAfter(s))}`);
      }
    }
    return {
      text: `${autoBreak ? '자동 돌파' : '돌파'}까지 ${energy} ${formatNumber(Math.ceil(req.qi - s.qi))} 부족`,
      action: G.breathActive(s) ? undefined : { target: 'breath', label: '호흡 보기' },
    };
  }
  if (!G.duelUnlocked(s)) {
    if (s.autoUpgrade && G.sectUnlocked(s)) return null;
    return { text: `심법 ${B.SWORD_UNLOCK_LEVEL}레벨에 비무가 열린다`, action: { target: 'buy-mentalArt', label: '심법 보기' } };
  }
  const lack = `돌파까지 명성 ${formatNumber(req.fame - s.fame)} 부족`;
  const auto = s.autoDuel && G.autoDuelUnlocked(s);
  if (outcome === 'win' && !auto && !s.duel) {
    return { text: `${lack} · ${G.foeShortName(s.rank)} 승리 예상`, action: { target: 'challenge', label: '도전 보기' } };
  }
  if (training && (!s.duel || s.duel.repeat)) {
    const { id, name, levels, cost } = training;
    const price = s.qi >= cost ? `필요 ${energy} ${formatNumber(cost)}` : `${energy} ${formatNumber(Math.ceil(cost - s.qi))} 더 필요`;
    return {
      text: `${lack}\n${name} +${levels} 후 ${G.foeShortName(s.rank)} 승리 예상\n${price}`,
      action: { target: `buy-${id}`, label: `${name} 보기` },
    };
  }
  const tasks = [auto && '비무', G.sectUnlocked(s) && s.autoUpgrade && '강화', autoBreak && '돌파'].filter(Boolean);
  return { text: tasks.length ? `${lack} · ${tasks.join('·')} 자동 진행 중` : lack };
}

/** 도전 단추 곁에서 무대 밖에서도 확인할 수 있는 결과. 패인은 끝난 판, 재도전 조건은 현재 능력을 쓴다. */
export function duelResult(s: G.GameState, end: Extract<G.GameEvent, { type: 'duelEnd' }>, forecast: Forecast): string {
  const foe = G.foeTitle(end.foe);
  if (end.won) {
    const req = G.breakRequirement(s.stage);
    const goal = req ? ` · 돌파 ${formatNumber(s.fame)}/${formatNumber(req.fame)}` : '';
    return `${foe} 격파 · 명성 +${formatNumber(end.fame)}${goal}`;
  }
  const why = end.reason === 'timeout' ? '시간 초과' : '체력 소진';
  return `${foe}에게 패배 · ${why} · ${duelHint(forecast)}`;
}

export function duelHint({ outcome, training }: Forecast): string {
  if (outcome === 'win') return '지금 도전하면 승리 예상';
  if (training) return `${training.name} ${training.target}레벨이면 승리 예상`;
  if (outcome === 'timeout') return '시간 부족 · 공격을 높인다';
  return outcome ? '패배 예상 · 무공을 더 익힌다' : '';
}
