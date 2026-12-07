import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { deserialize, serialize } from '../core/save';
import { realmTimelinePoints, realmTimelineSvg, runHistoryHtml, runSpeedDelta } from './charts';

describe('강호 기록 타임라인 차트와 회차 비교표', () => {
  it('경지 도달점이 둘 미만이면 차트를 비우고, 둘 이상이면 SVG를 만든다', () => {
    expect(realmTimelineSvg({ 'realm-0': 0 })).toBe('');
    const svg = realmTimelineSvg({ 'realm-0': 0, 'realm-1': 120, 'realm-2': 640 });
    expect(svg).toContain('<svg');
    expect(svg).toContain('polyline');
    expect(realmTimelinePoints({ 'realm-2': 640, 'realm-0': 0, 'realm-1': -1 })).toHaveLength(2);
  });

  it('직전 같은 갈래 회차와 견주어 단축·증가 비율을 계산한다', () => {
    expect(runSpeedDelta(75, 100)).toEqual({ text: '▼ 25% 단축', cls: 'run-fast' });
    expect(runSpeedDelta(120, 100)).toEqual({ text: '▲ 20% 길어짐', cls: 'run-slow' });
    expect(runSpeedDelta(100, null)).toEqual({ text: '첫 기록', cls: '' });
  });

  it('최근 회차 비교표는 최신순으로 최대 8건을 보여 주고 이전 저장의 누락된 runs도 안전하게 복원한다', () => {
    const runs: G.RunRecord[] = [
      { kind: 'rebirth', num: 1, seconds: 600, gained: 12, stage: 12 },
      { kind: 'rebirth', num: 2, seconds: 420, gained: 38, stage: 15 },
    ];
    const html = runHistoryHtml(runs);
    expect(html).toContain('2회');
    expect(html).toContain('▼ 30% 단축');
    expect(html).toContain('근골 +38');

    // runs 필드가 없던 구버전 저장도 안전하게 빈 배열로 읽힌다
    const s = G.createState();
    s.runs = runs;
    const raw = JSON.parse(serialize(s, 1000));
    delete raw.state.runs;
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded).not.toBeNull();
    expect(loaded!.runs).toEqual([]);
  });

  it('연표 SVG는 좁은 화면 반응형 축소를 위해 첫·중간·마지막 경지 한자와 시간 눈금 클래스를 구분해 붙인다', () => {
    const svg = realmTimelineSvg({
      'realm-0': 0,
      'realm-1': 300,
      'realm-3': 1800,
      'realm-5': 5400,
      'realm-8': 12000,
    });
    expect(svg).toContain('class="chart-tick chart-tick-realm"');
    expect(svg).toContain('class="chart-tick chart-tick-start"');
    expect(svg).toContain('class="chart-tick chart-tick-mid"');
    expect(svg).toContain('class="chart-tick chart-tick-end"');
    expect(svg.match(/class="chart-tick chart-tick-quarter"/g)).toHaveLength(2);
    expect(svg).toContain('class="chart-seal chart-seal-start"');
    expect(svg).toContain('class="chart-seal chart-seal-mid"');
    expect(svg).toContain('class="chart-seal chart-seal-end"');
  });

  it('경지가 둘뿐이면 시작·끝 경지 한자만 표시하고 선계 경지 기록도 1인자 호출로 그린다', () => {
    const two = realmTimelineSvg({ 'realm-0': 0, 'realm-1': 240 });
    expect(two).toContain('class="chart-seal chart-seal-start"');
    expect(two).toContain('class="chart-seal chart-seal-end"');
    expect(two).not.toContain('chart-seal-mid');

    const immortal = realmTimelineSvg({ 'realm-0': 0, 'realm-8': 36000, 'realm-9': 42000, 'realm-12': 96000 });
    expect(immortal).toContain('class="chart-seal chart-seal-start"');
    expect(immortal).toContain('class="chart-seal chart-seal-mid"');
    expect(immortal).toContain('class="chart-seal chart-seal-end"');
  });

  it('등선 전에는 하계 면만 그리고 선 끝을 둥글게 맺으며, 등선 뒤에는 세로 계선과 선계 옥색 면으로 가른다', () => {
    const mortalOnly = realmTimelineSvg({ 'realm-0': 0, 'realm-3': 1800, 'realm-7': 12000 });
    expect(mortalOnly).toContain('class="chart-area chart-area-mortal"');
    expect(mortalOnly).not.toContain('chart-area-immortal');
    expect(mortalOnly).not.toContain('chart-ascend-line');
    expect(mortalOnly).toContain('stroke-linecap="round"');
    expect(mortalOnly).toContain('stroke-linejoin="round"');

    const crossed = realmTimelineSvg({ 'realm-0': 0, 'realm-7': 24000, 'realm-8': 36000, 'realm-9': 48000, 'realm-12': 72000 });
    expect(crossed).toContain('class="chart-area chart-area-mortal"');
    expect(crossed).toContain('class="chart-area chart-area-immortal"');
    expect(crossed).toContain('class="chart-dot ascend"');
    expect(crossed).toContain('stroke-linecap="round"');
    expect(crossed).toContain('stroke-linejoin="round"');

    // 등선 지점(36000 / 72000 = 0.5 -> padL 104 + 0.5 * 672 = 440.0)에 세로 계선이 놓이고 두 면이 같은 경계에서 맞닿는다
    expect(crossed).toContain('<line class="chart-ascend-line" x1="440.0" y1="46" x2="440.0" y2="190.0" />');
    const mortalMatch = crossed.match(/class="chart-area chart-area-mortal" points="([^"]+)"/);
    const immortalMatch = crossed.match(/class="chart-area chart-area-immortal" points="([^"]+)"/);
    expect(mortalMatch?.[1].endsWith('440.0,190.0')).toBe(true);
    expect(immortalMatch?.[1].startsWith('440.0,190.0')).toBe(true);
  });

  it('막 등선한 직후에는 등선 세로 계선과 하계 면만 두고 빈 선계 면은 만들지 않으며, 선계 기록만 있으면 선계 면만 그린다', () => {
    const justAscended = realmTimelineSvg({ 'realm-0': 0, 'realm-8': 36000 });
    expect(justAscended).toContain('class="chart-ascend-line"');
    expect(justAscended).toContain('class="chart-area chart-area-mortal"');
    expect(justAscended).not.toContain('chart-area-immortal');

    const immortalOnly = realmTimelineSvg({ 'realm-8': 1000, 'realm-10': 5000 });
    expect(immortalOnly).toContain('class="chart-ascend-line"');
    expect(immortalOnly).toContain('class="chart-area chart-area-immortal"');
    expect(immortalOnly).not.toContain('chart-area-mortal');
  });
});
