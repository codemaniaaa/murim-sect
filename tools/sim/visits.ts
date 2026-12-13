/** npm run sim -- --visits. 접속한 시간만 직접 조작하고 나머지는 게임의 폐관 정산을 거친다. */
import { strict as assert } from 'node:assert';
import * as B from '../../src/core/balance';
import * as G from '../../src/core/game';
import { formatDuration } from '../../src/core/format';

type Act = (s: G.GameState, explore: boolean) => void;
type Route = '기본' | '파견 생략' | '연단로부터 재개';

function play(act: Act, every: number, minutes: number, visits: number, route: Route) {
  const s = G.createState();
  const seen: Record<string, number> = {};
  const ticks = Math.round((minutes * 60) / B.TICK);
  const interval = Math.round(every / B.TICK);
  let explore = route === '기본';
  const limit = (route === '파견 생략' ? 45 : 90) * visits;
  let visit = 0;
  function note() {
    if (G.sectUnlocked(s)) seen.입문 ??= visit;
    if (s.rebirths) seen.환골탈태 ??= visit;
    if (G.caveUnlocked(s)) seen.비동 ??= visit;
    if (s.ascended) seen.등선 ??= visit;
    if (s.pills) seen.단약 ??= visit;
    if (s.beast) seen.백호 ??= visit;
    if (s.avatarRecruits) seen.분신영입 ??= visit;
    if (s.branches) seen.분파 ??= visit;
    if (s.kalpas) seen.천겁 ??= visit;
    if (s.trueAt > 0) seen.엔딩 ??= visit;
  }
  while (visit < limit && !s.trueAt) {
    visit++;
    if (visit > 1) G.seclude(s, 86400 / visits - minutes * 60);
    note();
    for (let t = 0; t < ticks && !s.trueAt; t++) {
      if (t % interval === 0) {
        if (!explore && route === '연단로부터 재개' && G.furnaceUnlocked(s)) {
          // 연단로에서 비동을 찾아간 뒤 플레이어가 직접 파견하고 자동 탐험을 켜는 경우다.
          console.log(`복구 직전 ${visit}회차 · 유물 ${s.relics}점 · 영천수 ${s.springs}병 · 제자 ${G.totalDisciples(s)}명`);
          assert.ok(!s.exploring && G.canExplore(s) && s.relics < B.RELICS.length && !s.springs);
          G.startExplore(s);
          G.setAutoExplore(s, true);
          explore = true;
          seen.파견재개 = visit;
        }
        act(s, explore);
      }
      G.tick(s);
      if (t % interval === 0) note();
    }
    note();
  }
  const events = Object.entries(seen).map(([name, n]) => `${name} ${n}회`).join(' · ');
  console.log(`${minutes}분 × ${visits}회 ${route} / ${events} / ${Math.ceil(visit / visits)}일째 · 유물 ${s.relics}점 · 단약 ${s.pills}알 · ${s.trueAt ? formatDuration(s.trueAt) : G.stageName(s.stage)}`);
  if (route !== '파견 생략') {
    assert.ok(s.trueAt > 0 && s.springs > 0 && s.pills > 0, '영천수 수급과 엔딩 확인');
    if (route === '연단로부터 재개') assert.ok(seen.파견재개 && seen.단약 >= seen.파견재개);
  }
}

export function compareVisits(act: Act, every: number) {
  for (const [minutes, visits] of [[5, 2], [15, 2], [30, 1]]) play(act, every, minutes, visits, '기본');
  play(act, every, 15, 2, '파견 생략');
  play(act, every, 15, 2, '연단로부터 재개');
}
