import * as B from '../core/balance';
import { formatNumber } from '../core/format';
import * as G from '../core/game';

export type EndingGoal = 'seals' | 'codex' | 'achievements' | 'codex-reward' | 'title-reward' | 'painting';
interface Goal {
  id: EndingGoal;
  label: string;
  detail: string;
}

/** 수령 시점은 완주 판정에 영향을 주지 않는다. */
export function conquered(s: G.GameState): boolean {
  return G.trueSummitReached(s) && s.seals === B.SEALS.length &&
    s.achievements.length === G.ACHIEVEMENTS.length && G.codexCount(s) === G.CODEX_ENTRIES.length;
}

/** 문이 열린 시각과 다시 읽는 지금의 문파를 구별한다. 한 갈래에 도전과 보상이 함께 남을 수도 있다. */
export function epilogue(s: G.GameState) {
  const goals: Goal[] = [];
  const rewards: Goal[] = [];
  const title = G.equippedTitle(s)?.title;
  const disciples = G.totalDisciples(s);
  const home = disciples ? [title, `제자 ${formatNumber(disciples)}명`, `분파 ${s.branches}곳`].filter(Boolean).join(' · ') : '';
  if (G.trueSummitReached(s)) {
    const seal = G.nextSeal(s);
    if (G.sealUnlocked(s) && seal) {
      goals.push({ id: 'seals', label: '금제', detail: `${seal.name}${s.sealing ? ' 진행 중' : ''} · ${B.SEALS.length - s.seals}개 남음` });
    }
    const missing = G.CODEX_ENTRIES.length - G.codexCount(s);
    if (missing) goals.push({ id: 'codex', label: '강호 화첩', detail: `${missing}점 남음` });
    const left = G.ACHIEVEMENTS.length - s.achievements.length;
    if (left) {
      const first = G.ACHIEVEMENTS.find(a => !s.achievements.includes(a.id));
      goals.push({ id: 'achievements', label: '업적', detail: `${first ? first.name + ' · ' : ''}${left}개 남음` });
    }
    const tiers = G.codexReachableTier(s) - s.codexClaimed;
    const titles = G.unclaimedAchievementCount(s);
    if (tiers > 0) rewards.push({ id: 'codex-reward', label: '강호 화첩', detail: `이정표 ${tiers}개 확인` });
    if (titles) rewards.push({ id: 'title-reward', label: '업적 · 칭호', detail: `보상 ${titles}개 확인` });
  }
  const record = conquered(s)
    ? `금제 ${s.seals}개 · 업적 ${s.achievements.length}개 · 화첩 ${G.CODEX_ENTRIES.length}점`
    : '';
  return { home, goals, rewards, record };
}
