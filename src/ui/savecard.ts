import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';

/**
 * 저장 책갈피와 불러오기 확인 카드에 적는 진행의 요약. 경지 이름을 크게 적고 그 아래에 플레이 시간을 적는다.
 * 전에는 한 줄로 이어 적어서('현경 숙련 · 플레이 20시간 0분') 지금 진행과 불러올 진행을 견주기 어려웠다
 */
export function saveSummary(s: G.GameState): { stage: string; detail: string } {
  return {
    stage: G.stageName(s.stage),
    detail: `플레이 ${formatDuration(s.time)}${s.rebirths > 0 ? ` · 환골탈태 ${formatNumber(s.rebirths)}번` : ''}`,
  };
}

/**
 * 마지막으로 이 브라우저에 저장한 지 얼마나 됐는가. 아직 저장한 적이 없으면 빈 글이다.
 * 10초마다 저장하니 보통 초로 적히고, 창이 잠들었다 깨면 분으로 넘어간다
 */
export function savedAgo(savedAt: number, now: number): string {
  if (savedAt <= 0) return '';
  const seconds = Math.max(0, Math.round((now - savedAt) / 1000));
  if (seconds < 2) return '방금';
  if (seconds < 60) return `${seconds}초 전`;
  return `${Math.floor(seconds / 60)}분 전`;
}
