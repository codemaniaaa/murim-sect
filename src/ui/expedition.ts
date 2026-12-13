import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber } from '../core/format';
import { floorArt } from '../stage/grotto';

/** 다음 유물의 층과 현재 파견 상태를 읽는다. */
export function caveView(s: G.GameState) {
  const short = G.exploreDisciples(s) - G.totalDisciples(s);
  const status = s.exploring ? '탐험 중' : short > 0 ? '충원 필요' : '파견 가능';
  return { ...floorArt(s.relics), status };
}

/** 깃발과 길을 같은 좌표에 놓는다. 위쪽 줄을 지나 오른쪽에서 아래쪽으로 돌아온다. */
function pin(i: number) {
  const column = i < 5 ? i : 9 - i;
  return { x: 11 + column * 19.5, y: (i < 5 ? 23 : 70) + (column % 2 ? 7 : 0) };
}

export function atlasHtml(): string {
  const roads = B.RIVALS.slice(1).map((_, i) => {
    const a = pin(i);
    const b = pin(i + 1);
    return `<line data-id="atlas-road-${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
  });
  const cells = B.RIVALS.map((rival, i) => {
    const { x, y } = pin(i);
    return `<button type="button" class="banner-cell" data-id="rival-banner-${i}" data-rival="${i}" aria-pressed="false"
        aria-controls="rival-info" style="--pin-x:${x}%;--pin-y:${y}%">
      <span class="banner-flag"><img data-id="rival-art-${i}" alt="" /><span class="banner-stamp" aria-hidden="true">服</span></span>
      <span class="banner-name">${rival.name}</span>
    </button>`;
  });
  return `<section class="atlas" aria-label="강호 세력도">
    <div class="atlas-title">
      <b>강호 세력도</b><span data-id="war-vault-count"></span>
      <button data-id="campaign-toggle" aria-expanded="false" aria-haspopup="dialog">전장 확대</button>
    </div>
    <div class="campaign-scene">
      <canvas aria-hidden="true" data-id="campaign-field"></canvas>
      <div class="campaign-caption"><span data-id="campaign-rank"></span><b data-id="campaign-name"></b></div>
      <span class="campaign-seal" data-id="campaign-seal" aria-hidden="true" hidden></span>
      <span class="campaign-advance" data-id="campaign-advance" aria-hidden="true" hidden></span>
    </div>
    <div class="banner-board" data-id="atlas-board">
      <img class="atlas-land" data-id="atlas-art" alt="" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${roads.join('')}</svg>
      ${cells.join('')}
    </div>
    <div class="atlas-info" id="rival-info" data-id="rival-info" role="status"></div>
  </section>`;
}

export function rivalStatus(s: G.GameState, i: number): string {
  if (i < s.rivals) return '복속 완료';
  if (i > s.rivals) return '미개방';
  return s.warring ? '공략 중' : '다음 맞수';
}

/** 조회로 목표를 바꾸지 않는다. 출정 단추와 자동 출정은 언제나 코어의 다음 맞수를 따른다. */
export function rivalInfo(s: G.GameState, index: number | null): string {
  if (index === null) return G.nextRival(s) ? '깃발을 누르면 문파의 병력과 공략 순서를 볼 수 있다' : '모든 문파를 복속시켰다';
  const rival = B.RIVALS[index];
  const status = index > s.rivals ? `${B.RIVALS[index - 1].name} 복속 후 개방` : rivalStatus(s, index);
  return `${index + 1}. ${rival.name} · 병력 ${formatNumber(rival.strength)} · ${status}`;
}
