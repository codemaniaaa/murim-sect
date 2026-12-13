import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber } from '../core/format';
import type { Forecast } from './next-action';

type DuelEnd = Extract<G.GameEvent, { type: 'duelEnd' }>;

/** 어느 생에서든 현재 서열로 복원한다. 선방 첫 상대에 강호에서의 백 승을 더하지 않는다. */
export function rankRoad(s: G.GameState) {
  const total = s.ascended ? B.IMMORTAL_FOE_COUNT : B.FOE_COUNT;
  const won = Math.max(0, Math.min(total, s.rank - (s.ascended ? B.IMMORTAL_FOE : 0)));
  const title = s.ascended ? '선방' : '강호 서열';
  const marks = [total, Math.round(total * 0.75), Math.round(total / 2), Math.round(total / 4), 1];
  const reached = won > 0 ? total - won + 1 : null;
  const next = marks.find((rank) => reached === null || rank < reached);
  const detail = next === undefined
    ? (s.ascended ? '선방 1위 격파' : '천하제일')
    : G.allFoesBeaten(s)
      ? `${G.stageName(B.STAGE_FINAL_FIVE)}에 천하오절 등장`
      : `${next}위까지 ${total - next + 1 - won}명`;
  return { title, marks, reached, detail, won, total };
}

/** 현재 만날 수 있는 상대와 전체 서열을 구분한다. 예측은 아직 만나지 못한 오절을 넘지 않는다. */
export function ladderSummary(s: G.GameState) {
  const { title, won, total, detail } = rankRoad(s);
  const available = G.foeLimit(s) - s.rank;
  const wins = G.winStreak(s);
  const progress = `${won} / ${total}명 격파`;
  const note = available <= 0 ? detail
    : available === 1 && won + 1 === total ? '마지막 상대'
    : wins > 0 ? `${G.foeRank(s.rank + wins - 1)}위까지 승리 예상` : '';
  return { title, detail: note ? `${progress} · ${note}` : progress };
}

/** 양쪽 체력이 함께 바뀌는 순간에도 최대치와 비율이 섞이지 않게 한다. */
export function hpPercent(hp: number, max: number): number {
  return max > 0 ? Math.ceil(100 * Math.max(0, Math.min(1, hp / max))) : 0;
}

export function resultText(e: DuelEnd) {
  if (e.repeat) return null;
  const foe = G.foeShortName(e.foe);
  return {
    seal: e.won ? '승' : '패',
    name: foe,
    detail: e.won ? `명성 +${formatNumber(e.fame)}` : e.reason === 'timeout' ? '시간 초과' : '체력 소진',
  };
}

/** 승리 보상은 이미 명성에 반영돼 있다. 다음 돌파가 없는 경지에서는 목표를 덧붙이지 않는다. */
export function fameGoal(s: G.GameState) {
  const req = G.breakRequirement(s.stage);
  if (!req) return '';
  const left = Math.max(0, req.fame - s.fame);
  return left > 0 ? `돌파까지 명성 ${formatNumber(left)}` : '돌파 명성 충족';
}

/** 전투 중에는 실제 잔여 시간만 표시한다. 지난 예상과 새로 바뀐 능력을 한 판의 정보로 섞지 않는다. */
export function boutAdvice(s: G.GameState, forecast: Forecast) {
  const d = s.duel;
  if (d && !d.repeat && !d.tour && d.foe === s.rank) {
    const left = Math.max(0, B.DUEL_TIME_LIMIT - d.elapsed);
    const mine = hpPercent(d.heroHp, G.heroStats(s).hp);
    const theirs = hpPercent(d.foeHp, G.duelFoeStats(d).hp);
    return {
      state: 'live', heading: `비무 중 · ${left.toFixed(1)}초 남음`,
      detail: `내 체력 ${mine}% · 상대 체력 ${theirs}%`, target: null,
    } as const;
  }
  const { bout, training } = forecast;
  if (!bout) {
    const summit = s.ascended || s.rank >= B.FOE_COUNT;
    return {
      state: summit ? 'won' : 'locked',
      heading: summit ? (s.ascended ? '선방 1위' : '천하제일') : '천하오절',
      detail: summit ? '모든 상대를 꺾었다' : `${G.stageName(B.STAGE_FINAL_FIVE)}에 만날 수 있다`,
      target: null,
    } as const;
  }
  const time = `약 ${bout.seconds.toFixed(1)}초`;
  const ult = bout.ult ? ' · 자동 절초 포함' : '';
  if (bout.outcome === 'win') {
    const required = G.breakRequirement(s.stage)?.fame;
    const missing = required ? required - s.fame - G.fameReward(s.rank) : 0;
    return {
      state: 'win', heading: `승리 예상 · ${time}${ult}`,
      detail: !required ? '지금 힘으로 이길 수 있다' : missing > 0
        ? `승리 후 돌파까지 명성 ${formatNumber(missing)} 부족`
        : '승리 후 돌파에 필요한 명성 충족',
      target: null,
    } as const;
  }
  const heading = bout.outcome === 'timeout' ? `${B.DUEL_TIME_LIMIT}초 제한 초과 예상${ult}` : `체력 소진 예상 · ${time}${ult}`;
  const energy = s.ascended ? '영력' : '내공';
  const sword = s.ascended ? B.IMMORTAL_ARTS.swordArt : B.SKILLS.swordArt.name;
  const speed = s.ascended ? B.IMMORTAL_ARTS.footwork : B.SKILLS.footwork.name;
  const guard = s.ascended ? B.IMMORTAL_ARTS.bodyGuard : B.SKILLS.bodyGuard.name;
  const fallback = !s.skills.footwork ? `${sword} 강화로 공격을 높인다`
    : bout.outcome === 'timeout' || !s.skills.bodyGuard ? `${sword}과 ${speed}을 올린다`
    : `${guard} 강화로 버티거나 ${sword}과 ${speed}을 올린다`;
  const price = training && (s.qi < training.cost
    ? `${energy} ${formatNumber(Math.ceil(training.cost - s.qi))} 부족`
    : `필요 ${energy} ${formatNumber(training.cost)}`);
  return {
    state: 'loss', heading,
    detail: training ? `${training.name} ${training.target}레벨이면 승리 예상\n${price}` : fallback,
    target: training?.id ?? null,
  } as const;
}
