import * as B from '../core/balance';
import * as G from '../core/game';
import { formatMultiplier, formatNumber } from '../core/format';
import { stepProgress, unlockProgress } from './tabs';

export const manualArt: Record<B.SkillId, string> = {
  mentalArt: 'manual-breath.webp',
  swordArt: 'manual-sword.webp',
  footwork: 'manual-step.webp',
  bodyGuard: 'manual-aegis.webp',
};

const immortalManualArt: Record<B.SkillId, string> = {
  mentalArt: 'manual-heaven-breath.webp',
  swordArt: 'manual-heaven-sword.webp',
  footwork: 'manual-heaven-step.webp',
  bodyGuard: 'manual-heaven-aegis.webp',
};

/** 책등과 초식 목록은 등선한 뒤부터 같은 공법 이름과 표지를 쓴다. */
export function manualCover(id: B.SkillId, ascended: boolean, level = 0) {
  const skill = B.SKILLS[id];
  const base = ascended ? immortalManualArt[id] : manualArt[id];
  const awake = level >= B.FORM_MILESTONES[0];
  return {
    name: ascended ? B.IMMORTAL_ARTS[id] : skill.name,
    role: ascended && id === 'mentalArt' ? '영력 생산' : skill.role,
    awake,
    file: awake ? base.replace('.webp', '-awake.webp') : base,
    fallback: awake ? base : manualArt[id],
  };
}

/** 다음 한 권만 미리 펼친다. 환골탈태 뒤에도 익힌 무공은 남아 있으므로 현재 경지만으로 잠그지 않는다. */
export function nextManual(s: G.GameState) {
  const id = B.SKILL_ORDER.find((skill) => s.skills[skill] <= 0);
  if (!id || id === 'mentalArt') return null;
  if (id === 'swordArt') {
    const goal = B.SWORD_UNLOCK_LEVEL;
    return {
      id,
      condition: `심법 ${goal}레벨`,
      remaining: `${goal - s.skills.mentalArt}레벨 남음`,
      progress: unlockProgress(s.skills.mentalArt, goal),
    };
  }
  const stage = id === 'footwork' ? B.STAGE_FOOTWORK : B.STAGE_BODYGUARD;
  const req = G.breakRequirement(s.stage);
  if (!req) return null;
  const remaining = s.fame < req.fame ? `명성 ${formatNumber(Math.ceil(req.fame - s.fame))} 부족`
    : s.qi < req.qi ? `내공 ${formatNumber(Math.ceil(req.qi - s.qi))} 부족` : '돌파 가능';
  return {
    id,
    condition: `${G.stageName(stage)} 진입`,
    remaining,
    progress: stepProgress(s.qi, req.qi, s.fame, req.fame),
  };
}

/** 검법을 열기 전, 한 번에 살 수 있는 양과 다음 한 레벨의 부족분을 구분한다. */
export function practiceHint(s: G.GameState) {
  const level = s.skills.mentalArt;
  const left = B.SWORD_UNLOCK_LEVEL - level;
  const { count } = G.affordableLevels(s, 'mentalArt', left);
  if (count >= left) return '검법 해금 가능';
  if (count > 0) return `최대 +${count} 가능`;
  return `내공 ${Math.ceil(G.skillCost('mentalArt', level) - s.qi)} 부족`;
}

/** 직접 누른 강화만 모은다. 사이에 대리 강화가 있어도 그 레벨을 더하지 않는다. */
export function trainingGain(before: number, after: number, previous?: { levels: number; forms: number }) {
  return {
    levels: (previous?.levels ?? 0) + after - before,
    forms: (previous?.forms ?? 0) + G.milestoneCount(after) - G.milestoneCount(before),
  };
}

const seasons = [
  { title: '산문의 봄', yard: 'yard-spring.webp', file: 'sect-spring.webp' },
  { title: '녹음 짙은 여름', yard: 'yard-summer.webp', file: 'sect-summer.webp' },
  { title: '단풍 든 가을', yard: 'yard-autumn.webp', file: 'chapter-sect.webp' },
  { title: '설산의 겨울', yard: 'yard-winter.webp', file: 'sect-winter.webp' },
];

/** 새 계층의 첫 제자나 장로가 실제로 들어온 날에 계절이 바뀐다. */
export function sectSeason(disciples: readonly number[]) {
  for (let tier = seasons.length - 1; tier > 0; tier--) {
    if (disciples[tier] > 0) return seasons[tier];
  }
  return seasons[0];
}

export const hallArt: Record<B.HallId, string> = {
  trainingGround: 'works-training.webp',
  escortAgency: 'works-escort.webp',
  seclusionRoom: 'works-seclusion.webp',
};

/** 연속 증축 직전과 현재의 효과를 두 번 모두 게임의 계산으로 읽는다. */
export function hallGain(s: G.GameState, id: B.HallId, before: number): string {
  const previous = { ...s, halls: { ...s.halls, [id]: before } };
  const value = (state: G.GameState) => {
    switch (id) {
      case 'trainingGround': return formatMultiplier(G.trainingMult(state));
      case 'escortAgency': return formatNumber(G.escortIncome(state));
      case 'seclusionRoom': return `+${Math.round(100 * G.seclusionBonus(state))}%`;
    }
  };
  return `${id === 'escortAgency' ? '초당 ' : ''}${value(previous)} → ${value(s)}`;
}

/** 연속 돌파는 마지막에 들어선 경지를 그린다. 입문과 등선은 별도의 장면이다. */
export function breakthroughArt(stage: number, steps = 1): string | null {
  const n = B.SUBSTAGE_NAMES.length;
  const entry = stage - stage % n;
  if (entry <= 0 || stage > B.IMMORTAL_STAGE_END || entry === B.IMMORTAL_STAGE || entry <= stage - steps) return null;
  return `break-realm-${entry / n}.webp`;
}

/** 현재 생의 경지가 낮아져도 최고 경지까지는 다시 볼 수 있다. */
export function riseHistory(peak: number): number[] {
  const stages: number[] = [];
  for (let stage = 0; stage <= Math.min(peak, B.IMMORTAL_STAGE_END); stage += B.SUBSTAGE_NAMES.length) {
    if (breakthroughArt(stage)) stages.push(stage);
  }
  return stages;
}

export function breakthroughEffect(stage: number, steps = 1): string {
  return `기본 ${G.immortalStage(stage) ? '영력' : '내공'} 생산 · 공격 · 체력 ${formatMultiplier(B.STAGE_MULT ** steps)}`;
}

/** 전각 수는 보이는 건물을 센다. 증축은 지금 실제로 누를 수 있는 곳만 센다. */
export function hallOverview(s: G.GameState): { count: number; note: string } {
  const open = B.HALL_ORDER.filter((id) => G.hallUnlocked(s, id));
  const count = open.length + [G.weaponUnlocked(s), G.elixirUnlocked(s), G.libraryUnlocked(s)].filter(Boolean).length;
  const ready = open.filter((id) => G.canUpgradeHall(s, id));
  const note = !open.length
    ? `${G.stageName(B.STAGE_HALLS)}에 약방과 연무장 개방`
    : ready.length === 1
      ? `${B.HALLS[ready[0]].name} 증축 가능`
      : `증축 가능 ${ready.length}곳`;
  return { count, note };
}
