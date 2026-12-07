/**
 * 돌파 줄에 띄우는 예상 시간(ETA)과 툴팁 풀이.
 * 순수 계산만 수행하며 코어 상태를 바꾸지 않는다.
 */
import { formatDuration, formatNumber } from '../core/format';
import * as G from '../core/game';

const MAX_ETA_SECONDS = 86400 * 365;

/** 현재 초당 생산량으로 부족분을 채우는 데 걸리는 예상 시간. 이미 찼거나 생산이 0이면 null */
export function etaText(have: number, need: number, rate: number): string | null {
  if (have >= need || rate <= 0 || !Number.isFinite(need)) return null;
  const sec = Math.ceil((need - have) / rate);
  if (sec <= 0) return null;
  if (sec > MAX_ETA_SECONDS) return '1년 이상';
  return `약 ${formatDuration(sec)}`;
}

/** 돌파 줄과 사다리에 상시 적는 예상 시간. 1년이 넘으면 적지 않는다(null) */
export function breakEtaText(have: number, need: number, rate: number): string | null {
  if (have >= need || rate <= 0 || !Number.isFinite(need)) return null;
  const sec = Math.ceil((need - have) / rate);
  if (sec <= 0 || sec > MAX_ETA_SECONDS) return null;
  return `약 ${formatDuration(sec)}`;
}

/** 돌파 줄 내공/영력 막대의 툴팁 */
export function breakQiTip(s: G.GameState, reqQi: number): string {
  const energy = s.ascended ? '영력' : '내공';
  if (s.qi >= reqQi) return `${energy} 조건 충족`;
  const eta = etaText(s.qi, reqQi, G.qiRate(s));
  return `${energy} ${formatNumber(reqQi - s.qi)} 부족${eta ? ` · ${eta}` : ''}`;
}
