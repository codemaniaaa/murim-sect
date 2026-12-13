import * as B from '../core/balance';
import * as G from '../core/game';
import { formatDuration, formatMultiplier, formatNumber, formatRate } from '../core/format';
import { relicWorks } from './mortal';

/** 제자와 복속 수를 고정하고 분파 유무만 비교한다. 이미 배수가 붙은 총수입에 한 번 더 곱하지 않는다. */
export function incenseLedger(s: G.GameState) {
  const total = G.incenseRate(s);
  const base = total / G.branchMult(s);
  const fromBranches = total - base;
  const next = G.nextArtifact(s) ?? (G.kalpaUnlocked(s) && !s.guard ? B.GUARD : null);
  const source = `제자 ${formatNumber(G.totalDisciples(s))}명 · 복속 ${s.rivals}곳 · 분파 ${s.branches}곳`;
  const gain = s.branches ? `분파 몫 +${formatRate(fromBranches)}/초` : `제자 한 명당 ${formatRate(G.incensePerDisciple(s))}/초`;
  const goal = next ? `${next.name} · 향화 ${formatNumber(s.incense)} / ${formatNumber(next.cost)}` : '';
  return { total, base, fromBranches, source, gain, goal, ratio: next ? Math.min(1, s.incense / next.cost) : 0 };
}

export function branchReward(s: G.GameState, index: number): string {
  const base = G.incenseRate(s) / G.branchMult(s);
  const after = base * (1 + B.BRANCH_INCENSE_BONUS * (index + 1));
  return `초당 향화 ${formatRate(after - base * B.BRANCH_INCENSE_BONUS)} → ${formatRate(after)}`;
}

/** 획득 시점의 다른 조건은 그대로 두고 이 유물 하나가 적용된 효과만 보여 준다. */
export function relicReward(s: G.GameState, index: number, fallback: string): string {
  const relic = B.RELICS[index];
  if (!relicWorks(relic.kind, s.ascended)) {
    const left = B.RELICS.length - index - 1;
    return left ? `심층까지 유물 ${left}점 남음` : '비동 심층 개방 · 영천수를 길어 올 수 있다';
  }
  if (relic.kind !== 'silver' && relic.kind !== 'qi') return fallback;
  const rate = relic.kind === 'silver' ? G.silverRate : G.qiRate;
  const unit = relic.kind === 'silver' ? '은자' : '내공';
  const before = rate({ ...s, relics: index });
  const after = rate({ ...s, relics: index + 1 });
  return `초당 ${unit} ${formatNumber(before)} → ${formatNumber(after)}`;
}

/** 중간 층을 건너뛸 수 없고 자동 탐험만으로 충원하지도 않는다. */
export function expeditionTrail(s: G.GameState): string {
  const automatic = G.automationUnlocked(s) && s.autoExplore;
  const missing = G.exploreDisciples(s) - G.totalDisciples(s);
  const next = G.nextRelic(s);
  const route = next
    ? `심층까지 유물 ${B.RELICS.length - s.relics}점 · ${next.name}부터 차례로 수집`
    : s.ascended ? `영천수 ${formatNumber(G.springStock(s))}병 보유 · 한 병으로 단약 한 알`
      : `영천수 ${formatNumber(s.springs)}병 · 내공 생산 ${formatMultiplier(G.springMult(s))}`;
  if (missing > 0) return `${route}. 충원이 필요하다`;
  if (!G.automationUnlocked(s)) return route;
  if (!automatic) return `${route}. 다음 파견은 직접 보낸다`;
  const need = next ? B.RELICS[s.relics + 1]?.disciples : undefined;
  if (need && need > G.totalDisciples(s)) return `${route}. 다음 층은 제자 ${need}명부터 자동 파견`;
  return `${route}. 자동 탐험 중`;
}

export function needsExpedition(s: G.GameState): boolean {
  if (!G.furnaceUnlocked(s) || !G.caveUnlocked(s) || s.exploring || s.baking || G.springStock(s) >= 1) return false;
  return !(G.automationUnlocked(s) && s.autoExplore && G.canExplore(s));
}

export function guardPreview(s: G.GameState, now: number) {
  const after = s.guard ? now : G.kalpaForecast({ ...s, guard: true }).withstood;
  const text = s.guard
    ? `체력 ×${B.GUARD.mult} · 천겁 ${now}/${B.KALPA_BOLTS}줄기 견딤`
    : `체력 ×${B.GUARD.mult} · 견디는 번개 ${now} → ${after}줄기`;
  return { now, after, text };
}

/** 폐관이 끝난 뒤에는 수입이 계속 바뀐다. 보고에는 출발과 귀환 때의 값만 쓴다. */
export function homecomingLines(r: G.SeclusionReport): [string, string][] {
  const lines: [string, string][] = [];
  if (r.incense > 0) lines.push(['하계 향화', `+${formatNumber(r.incense)}`]);
  if (r.beastJoined) lines.push(['첫 동행', `${B.BEAST_NAME}가 곁에 왔다`]);
  if (r.disciples > 0) lines.push(['분신', `${r.avatarBefore ? '' : '첫 영입 기록 · '}제자 +${formatNumber(r.disciples)}명`]);
  if (r.branches > 0) {
    const first = B.BRANCHES[r.branchBefore].name;
    lines.push(['분파 설립', r.branches === 1 ? first : `${first} 외 ${r.branches - 1}곳`]);
  }
  if (r.incenseRateAfter > r.incenseRateBefore) {
    lines.push(['초당 향화', `${formatRate(r.incenseRateBefore)} → ${formatRate(r.incenseRateAfter)}`]);
  }
  return lines;
}

export function artifactWait(s: G.GameState, cost: number): string {
  const short = cost - s.incense;
  const rate = G.incenseRate(s);
  if (short <= 0) return '향화를 바쳐 벼린다';
  if (rate <= 0) return '하계 문파에서 제자를 들이면 향화가 쌓인다';
  return `현재 수입으로 ${formatDuration(Math.ceil(short / rate))} 뒤 벼릴 수 있다`;
}
