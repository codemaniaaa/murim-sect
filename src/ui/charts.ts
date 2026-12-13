/**
 * 강호 기록의 경지 도달 타임라인 수묵 차트(SVG)와 환골탈태·천겁 최근 회차 비교표.
 * 외부 차트 라이브러리 없이 가벼운 SVG와 표 마크업만 돌려준다.
 */
import * as B from '../core/balance';
import { formatDuration, formatNumber } from '../core/format';
import * as G from '../core/game';
import { REALM_SEALS } from './record';

export interface RealmPoint {
  realm: number;
  at: number;
  seal: string;
  name: string;
}

/** 경지 이름(소단계 빼고 큰 경지만) */
function realmTitle(realm: number): string {
  const mortalCount = B.REALM_NAMES.length;
  return realm < mortalCount ? B.REALM_NAMES[realm] : (B.IMMORTAL_REALM_NAMES[realm - mortalCount] ?? '');
}

/** 기록에서 시각이 남은 경지 도달점을 차례로 뽑는다 */
export function realmTimelinePoints(annals: Record<string, number>): RealmPoint[] {
  const pts: RealmPoint[] = [];
  for (const [key, at] of Object.entries(annals)) {
    const match = /^realm-(\d+)$/.exec(key);
    if (!match || at < 0) continue;
    const realm = Number(match[1]);
    pts.push({ realm, at, seal: REALM_SEALS[realm] ?? '', name: realmTitle(realm) });
  }
  pts.sort((a, b) => a.realm - b.realm);
  return pts;
}

/** 경지 도달 타임라인 수묵 SVG. 도달점이 둘 미만이면 빈 글 */
export function realmTimelineSvg(annals: Record<string, number>): string {
  const pts = realmTimelinePoints(annals);
  if (pts.length < 2) return '';
  const W = 820;
  const H = 236;
  const padL = 104;
  const padR = 44;
  const padT = 46;
  const padB = 46;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxAt = Math.max(1, pts[pts.length - 1].at);
  const maxRealm = Math.max(1, pts[pts.length - 1].realm);

  const sx = (at: number) => padL + (at / maxAt) * innerW;
  const sy = (realm: number) => padT + innerH - (realm / maxRealm) * innerH;

  const coords = pts.map((p) => ({ ...p, x: sx(p.at), y: sy(p.realm) }));
  const line = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const baseY = (padT + innerH).toFixed(1);
  const areaOf = (slice: typeof coords) => {
    const ptsStr = slice.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    return `${slice[0].x.toFixed(1)},${baseY} ${ptsStr} ${slice[slice.length - 1].x.toFixed(1)},${baseY}`;
  };

  // 등선 지점(연기 초입)을 경계로 하계와 선계의 면을 나누고 세로 계선을 긋는다
  const ascendRealm = B.REALM_NAMES.length;
  const ascendIdx = coords.findIndex((p) => p.realm >= ascendRealm);
  let areas = '';
  let ascendRule = '';
  if (ascendIdx < 0) {
    areas = `<polygon class="chart-area chart-area-mortal" points="${areaOf(coords)}" />`;
  } else {
    const ascendX = coords[ascendIdx].x.toFixed(1);
    ascendRule = `<line class="chart-ascend-line" x1="${ascendX}" y1="${padT}" x2="${ascendX}" y2="${baseY}" />`;
    if (ascendIdx > 0) {
      areas += `<polygon class="chart-area chart-area-mortal" points="${areaOf(coords.slice(0, ascendIdx + 1))}" />`;
    }
    if (ascendIdx < coords.length - 1) {
      areas += `<polygon class="chart-area chart-area-immortal" points="${areaOf(coords.slice(ascendIdx))}" />`;
    }
  }

  // 라벨이 겹치지 않도록 처음·끝·중간 주요 지점만 경지 한자를 올린다
  const labelled = new Set<number>([0, coords.length - 1]);
  let lastLabelX = coords[0].x;
  for (let i = 1; i < coords.length - 1; i++) {
    const isAscend = coords[i].realm === ascendRealm;
    if (isAscend || (coords[i].x - lastLabelX >= 42 && coords[coords.length - 1].x - coords[i].x >= 38)) {
      labelled.add(i);
      lastLabelX = coords[i].x;
    }
  }

  const dots = coords
    .map((p, i) => {
      const first = i === 0;
      const last = i === coords.length - 1;
      const isAscend = p.realm === ascendRealm;
      const r = last ? 6.5 : 4.5;
      const cls = last ? 'chart-dot peak' : isAscend ? 'chart-dot ascend' : 'chart-dot';
      // 시작점은 가파르게 오르는 초반 선·두 번째 점과 겹치지 않게 점 왼쪽에 둔다
      const sealCls = first ? 'chart-seal chart-seal-start' : last ? 'chart-seal chart-seal-end' : 'chart-seal chart-seal-mid';
      const label = labelled.has(i)
        ? first
          ? `<text class="${sealCls}" x="${(p.x - 12).toFixed(1)}" y="${(p.y + 7).toFixed(1)}" text-anchor="end">${p.seal}</text>`
          : `<text class="${sealCls}" x="${p.x.toFixed(1)}" y="${(p.y - (last ? 13 : 12)).toFixed(1)}" text-anchor="middle">${p.seal}</text>`
        : '';
      return `<circle class="${cls}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}"><title>${p.name} · ${formatDuration(p.at)}</title></circle>${label}`;
    })
    .join('');

  const q1At = Math.round(maxAt * 0.25);
  const midAt = Math.round(maxAt * 0.5);
  const q3At = Math.round(maxAt * 0.75);
  const peak = coords[coords.length - 1];
  return `<div class="annals-chart">
    <div class="annals-sec-head"><b>경지 도달 흐름</b><span>${coords[0].name} → ${peak.name} · 총 ${formatDuration(maxAt)}</span></div>
    <svg class="timeline-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="경지 도달 타임라인">
      <line class="chart-grid" x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" />
      <line class="chart-grid" x1="${padL}" y1="${(padT + innerH / 2).toFixed(1)}" x2="${W - padR}" y2="${(padT + innerH / 2).toFixed(1)}" />
      <line class="chart-axis" x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" />
      <text class="chart-tick chart-tick-realm" x="${padL - 10}" y="${padT + 6}" text-anchor="end">${peak.name}</text>
      ${areas}
      ${ascendRule}
      <polyline class="chart-line" points="${line}" stroke-linecap="round" stroke-linejoin="round" />
      ${dots}
      <text class="chart-tick chart-tick-start" x="${padL}" y="${H - 10}" text-anchor="start">0</text>
      <text class="chart-tick chart-tick-quarter" x="${(padL + innerW * 0.25).toFixed(1)}" y="${H - 10}" text-anchor="middle">${formatDuration(q1At)}</text>
      <text class="chart-tick chart-tick-mid" x="${(padL + innerW * 0.5).toFixed(1)}" y="${H - 10}" text-anchor="middle">${formatDuration(midAt)}</text>
      <text class="chart-tick chart-tick-quarter" x="${(padL + innerW * 0.75).toFixed(1)}" y="${H - 10}" text-anchor="middle">${formatDuration(q3At)}</text>
      <text class="chart-tick chart-tick-end" x="${W - padR}" y="${H - 10}" text-anchor="end">${formatDuration(maxAt)}</text>
    </svg>
  </div>`;
}

/** 직전 같은 갈래 회차와 소요 시간을 비교한 문구 */
export function runSpeedDelta(currSec: number, prevSec: number | null): { text: string; cls: string } {
  if (prevSec === null || prevSec <= 0) return { text: '첫 기록', cls: '' };
  const diff = ((currSec - prevSec) / prevSec) * 100;
  if (Math.abs(diff) < 1) return { text: '비슷함', cls: '' };
  if (diff < 0) return { text: `▼ ${Math.round(-diff)}% 단축`, cls: 'run-fast' };
  return { text: `▲ ${Math.round(diff)}% 길어짐`, cls: 'run-slow' };
}

/** 최근 환골탈태·천겁 회차 비교표(최신 12건). 기록이 없으면 빈 글 */
export function runHistoryHtml(runs: readonly G.RunRecord[]): string {
  if (runs.length === 0) return '';
  // 각 항목의 직전 같은 갈래 회차 시간을 미리 매겨 둔다
  const prevByKind: Partial<Record<G.RunRecord['kind'], number>> = {};
  const annotated = runs.map((run) => {
    const prev = prevByKind[run.kind] ?? null;
    prevByKind[run.kind] = run.seconds;
    return { run, delta: runSpeedDelta(run.seconds, prev) };
  });
  const recent = annotated.slice(-12).reverse();
  const rows = recent
    .map(({ run, delta }) => {
      const kind = run.kind === 'rebirth' ? '환골탈태' : '천겁';
      const unit = run.kind === 'rebirth' ? '근골' : '선골';
      const gain = run.gained > 0 ? `${unit} +${formatNumber(run.gained)}` : '-';
      const returned = run.kind === 'rebirth' && run.returnSeconds !== undefined
        ? `<small class="run-climb">복귀 ${formatDuration(run.returnSeconds)}</small>`
        : '';
      return `<tr>
        <td>${run.num}회</td>
        <td>${kind}</td>
        <td>${G.stageName(run.stage)}${returned}</td>
        <td>${formatDuration(run.seconds)}</td>
        <td>${gain}</td>
        <td class="${delta.cls}">${delta.text}</td>
      </tr>`;
    })
    .join('');
  return `<div class="annals-runs">
    <div class="annals-sec-head"><b>최근 회차 비교</b><span>최근 ${recent.length}회</span></div>
    <table class="runs-table">
      <thead><tr><th>회차</th><th>갈래</th><th>도달 경지</th><th>한 생 전체</th><th>얻은 것</th><th>직전 대비</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}
