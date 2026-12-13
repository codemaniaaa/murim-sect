import * as B from '../core/balance';
import * as G from '../core/game';
import { formatDuration, formatMultiplier, formatNumber } from '../core/format';

/** 같은 사람을 세 번 만난다. 첫 승리에서는 아직 문도나 수입에 넣지 않는다. */
export const CHAPTERS = [
  {
    title: '산문 밖에서', speaker: '나그네 소하', art: 'thumb-bg-1-dawn.webp',
    quote: '산 아래까지 검 소리가 들렸습니다.',
    scene: '산적이 물러간 뒤에도 한 사람이 산문 밖에 서 있었다. 흙길에는 몇 번이고 같은 걸음을 따라 밟은 자국이 남았다.',
  },
  {
    title: '첫 절', speaker: '첫 제자 소하', art: 'thumb-bg-2.webp',
    quote: '그날의 검을 배우고 싶습니다.',
    scene: '일류에 오른 날, 낯익은 발자국이 마당까지 이어졌다. 소하는 두 번 절한 뒤 빗자루부터 집어 들었다.',
  },
  {
    title: '다시 만난 날', speaker: '첫 제자 소하', art: 'thumb-scene-rebirth.webp',
    quote: '다시 오실 줄 알았습니다, 장문인.',
    scene: '낯선 몸으로 돌아와 산문 앞에서 발을 멈췄다. 소하는 걸음 소리만 듣고도 문을 열었다. 뒤뜰에서는 여전히 제자들이 수련하고 있었다.',
  },
] as const;

export function chapterCount(s: G.GameState): number {
  if (s.rebirths > 0 || (s.annals.rebirth ?? -1) >= 0) return 3;
  if (G.sectUnlocked(s)) return 2;
  return s.rank > 0 || s.achievements.includes('duel-first') ? 1 : 0;
}

/** 첫 회차가 남은 때만 당시의 인원과 배수를 쓴다. 옛 저장이나 오래된 회차에는 지금의 인원임을 밝힌다. */
export function chapterFact(s: G.GameState, index: number): string {
  if (index === 0) return '첫 승리 · 소하와의 첫 만남';
  if (index === 1) return `일류 초입 · 첫 제자 영입 · 초당 은자 +${B.DISCIPLE_TIERS[0].income}`;
  const first = s.runs.find((r) => r.kind === 'rebirth' && r.num === 1);
  const followers = first?.keptDisciples === undefined
    ? `현재 제자 ${formatNumber(G.totalDisciples(s))}명`
    : `제자 ${formatNumber(first.keptDisciples)}명 유지`;
  return first ? `${followers} · 근골 ×1 → ${formatMultiplier(1 + B.BONE_BONUS * first.gained)}` : followers;
}

/** 한 생 전체의 길이와 환골탈태 뒤에 떠난 경지까지 다시 오르는 데 걸린 시간을 구별한다. */
export function climbReport(s: G.GameState): string {
  const climb = G.returnClimb(s);
  if (climb) return `${G.stageName(climb.goal)} 복귀 중 · ${formatDuration(s.lifeTime)} 경과`;
  for (let i = s.runs.length - 1; i >= 0; i--) {
    const recent = s.runs[i];
    if (recent.kind === 'rebirth' && recent.returnSeconds !== undefined && recent.stage <= B.STAGE_LAST) {
      return `최근 복귀 · ${G.stageName(recent.stage)}까지 ${formatDuration(recent.returnSeconds)}`;
    }
  }
  return '환골탈태 후 같은 경지에 돌아오면 걸린 시간을 기록한다';
}

/** 환골탈태와 나란히 비교할 현재 수련의 다음 목표. 대기 시간은 추측하지 않는다. */
export function keepTraining(s: G.GameState) {
  if (!G.canRebirth(s)) return null;
  const req = G.breakRequirement(s.stage);
  if (G.canAscend(s)) return { goal: '등선의 문', detail: `넘으면 영근 ${G.rootFor(s.bone)} 획득`, target: 'summit-row' };
  if (!req) return { goal: '천하제일', detail: '강호 서열 1위를 꺾으면 등선의 문이 열린다', target: 'realm-row' };
  const lack = [];
  if (s.qi < req.qi) lack.push(`내공 ${formatNumber(Math.ceil(req.qi - s.qi))}`);
  if (s.fame < req.fame) lack.push(`명성 ${formatNumber(req.fame - s.fame)}`);
  const ready = s.autoBreak && G.automationUnlocked(s) ? '자동 돌파 대기' : '지금 돌파 가능';
  return { goal: G.stageName(s.stage + 1), detail: lack.length ? `${lack.join(' · ')} 부족` : ready, target: 'realm-row' };
}

export function rebirthChoice(s: G.GameState): string {
  const kept = `제자 ${formatNumber(G.totalDisciples(s))}명과 은자는 그대로 남는다`;
  if (!G.canRebirth(s)) return kept;
  const bout = G.tourActive(s) ? '무림대회는 지금까지 이긴 판으로 정산한다' : s.duel ? '진행 중인 비무는 끝난다' : '';
  return [`${G.stageName(0)}으로 돌아간다`, kept, bout].filter(Boolean).join('. ');
}

/** 가장 싼 다음 한 명만 짚는다. 영입 단위와 은자는 사용자가 직접 결정한다. */
export function caveRecruitment(s: G.GameState) {
  if (!G.caveUnlocked(s) || s.exploring) return null;
  const missing = G.exploreDisciples(s) - G.totalDisciples(s);
  if (missing <= 0) return null;
  let tier = 0;
  let cost = G.discipleCost(0, s.disciples[0]);
  for (let t = 1; t < B.DISCIPLE_TIERS.length; t++) {
    if (!G.tierUnlocked(s, t)) continue;
    const next = G.discipleCost(t, s.disciples[t]);
    if (next < cost) {
      tier = t;
      cost = next;
    }
  }
  const price = cost <= s.silver ? `은자 ${formatNumber(cost)}` : `은자 ${formatNumber(Math.ceil(cost - s.silver))} 더 필요`;
  return { missing, tier, cost, note: `${B.DISCIPLE_TIERS[tier].name} 한 명 · ${price}` };
}

export function caveDestination(s: G.GameState): string {
  return G.deepCaveOpen(s) ? '비동 심층' : `비동 ${s.relics + 1}층`;
}

export function springSource(s: G.GameState): string {
  if (G.deepCaveOpen(s)) return s.exploring ? '비동 심층에서 영천수를 길어 오고 있다' : '비동 심층에 탐험대를 보내 영천수를 얻는다';
  return `유물 ${B.RELICS.length - s.relics}점을 더 모으면 영천수가 있는 심층이 열린다`;
}
