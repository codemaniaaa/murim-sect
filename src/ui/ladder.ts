/**
 * 잠긴 책갈피 패널에 그리는 경지 해금 사다리(4-1).
 * 순수 계산만 수행하며 코어 상태를 바꾸지 않는다.
 */
import { formatNumber } from '../core/format';
import * as G from '../core/game';
import { breakEtaText } from './preview';
import { stepProgress } from './tabs';

/** 사다리에 한 번에 그리는 최대 마디 수. 남은 마디가 이를 넘으면 목표 쪽 마지막 마디들만 그린다 */
export const LADDER_MAX = 6;

export type LadderStepState = 'done' | 'current' | 'upcoming';

export interface LadderStep {
  /** 이 마디를 시작하는 경지 단계 */
  from: number;
  /** 이 마디를 넘으면 도달하는 경지 단계 */
  to: number;
  /** 도달할 경지 이름(예: '연기 숙련') */
  label: string;
  /** 지난 마디(done), 지금 마디(current), 앞선 마디(upcoming) */
  state: LadderStepState;
  /** 이 마디 돌파에 필요한 내공/영력 */
  reqQi: number;
  /** 이 마디 돌파에 필요한 명성 */
  reqFame: number;
  /** 이 마디의 진척(0~1). 지난 마디는 1, 뒤의 마디는 0 */
  progress: number;
}

export interface LadderCurrent {
  from: number;
  to: number;
  fromLabel: string;
  toLabel: string;
  qi: number;
  reqQi: number;
  fame: number;
  reqFame: number;
  eta: string | null;
  progress: number;
}

export interface LadderView {
  /** 보이는 구간의 시작 경지 단계 */
  startStage: number;
  /** 보이는 구간의 시작 경지 이름(예: '연기 초입') */
  startLabel: string;
  /** 표시할 마디들(최대 maxSteps개). 항상 targetStage로 끝난다 */
  steps: LadderStep[];
  /** 앞쪽에서 생략된 마디 수 */
  skipped: number;
  /** 지금 도전 중인 마디의 상세 정보. 아직 해당 세계에 오르지 않았거나 이미 목표를 넘었으면 null */
  current: LadderCurrent | null;
}

/**
 * startStage에서 targetStage까지의 돌파 사다리를 계산한다.
 * - 마디 수가 maxSteps(기본 6)를 넘으면 마지막 maxSteps개(목표에 가까운 쪽)만 담는다.
 * - 지난 마디는 done(진척 1), 현재 경지(s.stage)의 마디는 current(선형 진척), 그 뒤는 upcoming(진척 0)이다.
 * - 아직 startStage에 이르지 못한 경우(예: 등선 전 선부 미리 보기)에는 모든 마디를 upcoming으로 두고 current를 null로 둔다.
 */
export function ladderSteps(
  s: G.GameState,
  startStage: number,
  targetStage: number,
  maxSteps = LADDER_MAX,
): LadderView {
  const safeStart = Math.max(0, startStage);
  const safeTarget = Math.max(safeStart, targetStage);
  const total = safeTarget - safeStart;
  const limit = Math.max(1, maxSteps);
  const windowStart = total > limit ? safeTarget - limit : safeStart;
  const skipped = windowStart - safeStart;

  const currentReq = s.stage >= safeStart && s.stage < safeTarget ? G.breakRequirement(s.stage) : null;
  const currentProg = currentReq ? stepProgress(s.qi, currentReq.qi, s.fame, currentReq.fame) : 0;

  const steps: LadderStep[] = [];
  for (let from = windowStart; from < safeTarget; from++) {
    const to = from + 1;
    const req = G.breakRequirement(from);
    const reqQi = req?.qi ?? 0;
    const reqFame = req?.fame ?? 0;
    let state: LadderStepState;
    let progress: number;
    if (s.stage >= to) {
      state = 'done';
      progress = 1;
    } else if (s.stage === from) {
      state = 'current';
      progress = currentProg;
    } else {
      state = 'upcoming';
      progress = 0;
    }
    steps.push({
      from,
      to,
      label: G.stageName(to),
      state,
      reqQi,
      reqFame,
      progress,
    });
  }

  const current: LadderCurrent | null = currentReq
    ? {
        from: s.stage,
        to: s.stage + 1,
        fromLabel: G.stageName(s.stage),
        toLabel: G.stageName(s.stage + 1),
        qi: s.qi,
        reqQi: currentReq.qi,
        fame: s.fame,
        reqFame: currentReq.fame,
        eta: breakEtaText(s.qi, currentReq.qi, G.qiRate(s)),
        progress: currentProg,
      }
    : null;

  return {
    startStage: windowStart,
    startLabel: G.stageName(windowStart),
    steps,
    skipped,
    current,
  };
}

/**
 * 사다리의 짜임. 이 글이 같으면 그려 둔 틀을 그대로 두고 수치만 고친다(ladderLive).
 * 영력이 쌓여 숫자와 막대만 바뀔 때마다 틀을 통째로 다시 지었더니, 사다리를 펼쳐 둔 3초 동안 29번에 걸쳐 요소 1,247개가 새로 생겼다.
 * 틀에 박히는 것만 담는다. 어느 책갈피인가, 보이는 마디와 그 상태와 드는 양, 지금 마디가 어디이고 명성 줄이 있는가.
 * 드는 양은 적힌 글로 담는다. 숫자 표기를 바꾸면 틀에 적힌 글도 달라지기 때문이다.
 * 진척, 쌓인 양, 남은 시간은 담지 않는다. 그것들이 틀을 다시 짓게 만들던 것이다
 */
export function ladderShape(id: string, view: LadderView): string {
  const cur = view.current;
  return [
    id,
    view.startStage,
    view.skipped,
    ...view.steps.map((step) => `${step.to}:${step.state}:${formatNumber(step.reqQi)}`),
    cur ? `${cur.from}>${cur.to}:${cur.reqFame > 0 ? 'fame' : 'qi'}` : 'none',
  ].join('|');
}

/** 틀은 그대로 두고 갈아 적는 값 */
export interface LadderLive {
  /** 보이는 마디마다 막대가 찬 몫. 스타일의 --step-fill에 그대로 적는다 */
  fills: string[];
  /** 지금 마디의 '쌓인 내공(영력) / 드는 양'. 지금 마디가 없으면 빈 글 */
  qi: string;
  /** 지금 마디의 '쌓인 명성 / 드는 양'. 명성이 들지 않으면 빈 글 */
  fame: string;
  /** 지금 마디를 넘기까지 남은 시간. 알 수 없으면 빈 글 */
  eta: string;
}

/** 사다리에서 틀을 다시 짓지 않고 갈아 적는 값을 뽑는다. 쌓인 양은 드는 양을 넘겨 적지 않는다 */
export function ladderLive(view: LadderView): LadderLive {
  const cur = view.current;
  const pair = (have: number, need: number) => `${formatNumber(Math.min(have, need))} / ${formatNumber(need)}`;
  return {
    fills: view.steps.map((step) => step.progress.toFixed(3)),
    qi: cur ? pair(cur.qi, cur.reqQi) : '',
    fame: cur && cur.reqFame > 0 ? pair(cur.fame, cur.reqFame) : '',
    eta: cur?.eta ?? '',
  };
}
