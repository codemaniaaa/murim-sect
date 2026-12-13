import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';
import type { SavePreview } from '../core/save';

export const importProblem: Record<Extract<SavePreview, { problem: string }>['problem'], string> = {
  version: '더 새로운 판에서 저장했다. 최신 판으로 다시 연다.',
  legacy: '이전할 수 없는 옛 형식이다. 다른 저장 파일을 고른다.',
  foreign: '다른 게임의 파일이다. 무림문파에서 받은 파일을 고른다.',
  invalid: '저장 내용을 읽을 수 없다. 파일이나 붙여 넣은 내용을 확인한다.',
};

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

/** 파일을 고르는 칸에서 쓰는 것만 골라 적었다. 시험에서는 흉내 낸 것을 넣는다 */
export interface PickInput {
  files: ArrayLike<{ name: string; text(): Promise<string> }> | null;
  value: string;
}

/**
 * 고른 파일을 읽는다. 고른 것이 없으면 null이고, 읽지 못했으면 text가 null이다.
 * 읽었든 못 읽었든 고른 것을 비운다. 비우지 않으면 같은 파일을 다시 골라도 브라우저가 바뀐 것이 없다고 보고 알리지 않는다.
 * 전에는 읽기가 실패하면 받아 주는 곳이 없어서 아무 말도 뜨지 않았고, 같은 파일을 다시 고를 수도 없었다
 */
export async function readPicked(input: PickInput): Promise<{ name: string; text: string | null } | null> {
  const file = input.files?.[0];
  if (!file) return null;
  // 다음 선택까지 지우지 않도록 읽기를 기다리기 전에 비운다.
  input.value = '';
  let text: string | null;
  try {
    text = await file.text();
  } catch {
    text = null;
  }
  return { name: file.name, text };
}

export function downloadSave(text: string, label = '무림문파'): string {
  const stamp = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const name = `${label}-${stamp.getFullYear()}${two(stamp.getMonth() + 1)}${two(stamp.getDate())}-${two(stamp.getHours())}${two(stamp.getMinutes())}.txt`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return name;
}
