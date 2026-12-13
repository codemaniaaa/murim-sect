/** npm run --silent sim -- --pacing
 * 같은 봇의 접속 일정과 환골탈태 판단만 바꾼다. UI 추천은 폐관 정산 직후, 첫 조작 전에 읽는다.
 * 횟수는 코어 사건 수이며 한 번의 봇 판단으로 여러 구매와 돌파가 가능하다.
 */
import * as B from '../../src/core/balance';
import * as G from '../../src/core/game';
import { createForecast, returnAdvice } from '../../src/ui/next-action';
import { epilogue } from '../../src/ui/epilogue';

type Act = (s: G.GameState, ratio: number, together?: (steps: number) => void) => G.GameEvent[];

function milestones(s: G.GameState) {
  return { peak: s.peak, achievements: s.achievements.length, pictures: G.codexCount(s), seals: s.seals };
}

function ending(s: G.GameState) {
  const { goals, rewards, record } = epilogue(s);
  return { ...milestones(s), goals, rewards, record, time: Math.round(s.trueAt) };
}

function measure(act: Act, actEvery: number, minutes: number, visitsPerDay: number, ratio: number) {
  const s = G.createState();
  const forecast = createForecast();
  const firstSeconds = { duel: 0, win: 0, breakthrough: 0 };
  const visits = { sect: 0, rebirth: 0, ascend: 0, gate: 0, seals: 0 };
  const rows = [];
  let atGate: ReturnType<typeof ending> | undefined;
  const complete = () => s.trueAt > 0 && s.seals === B.SEALS.length;
  let visit = 0;
  let highest = 0;
  const interval = Math.round(actEvery / B.TICK);
  const ticks = Math.round(minutes * 60 / B.TICK);
  while (visit < 90 * visitsPerDay && !complete()) {
    visit++;
    const before = milestones(s);
    const breaks = { manual: 0, auto: 0, away: 0, revisited: 0, manualRevisited: 0, groups: 0, saved: 0 };
    const together = process.argv.includes('--together') ? (steps: number) => {
      breaks.groups++;
      breaks.saved += steps - 1;
    } : undefined;
    const resets = s.rebirths;
    const trials = s.kalpas;
    const record = (e: G.GameEvent, source: 'manual' | 'auto' | 'away') => {
      if (e.type === 'duelStart') firstSeconds.duel ||= Math.round(s.time);
      if (e.type === 'duelEnd' && e.won) firstSeconds.win ||= Math.round(s.time);
      if (e.type === 'breakthrough') {
        firstSeconds.breakthrough ||= Math.round(s.time);
        if (e.stage <= highest) {
          breaks.revisited++;
          if (source === 'manual') breaks.manualRevisited++;
        }
        highest = Math.max(highest, e.stage);
        breaks[source]++;
      }
    };
    if (visit > 1) G.seclude(s, 86400 / visitsPerDay - minutes * 60, e => record(e, 'away'));
    const arrival = G.stageName(s.stage);
    const advice = visit > 1 ? returnAdvice(s, forecast(s)) : null;
    const ready = {
      ascend: G.canAscend(s),
      doubleBone: G.canRebirth(s) && G.boneMultAfter(s) >= 2 * G.boneMult(s),
      doubleSpirit: G.canTribulate(s) && !(s.autoKalpa && G.autoKalpaUnlocked(s)) && G.sboneMultAfter(s) >= 2 * G.sboneMult(s),
      seal: G.canStartSeal(s),
    };
    const gateOnReturn = s.trueAt > 0;
    if (gateOnReturn && !atGate) atGate = ending(s);
    for (let t = 0; t < ticks && !complete(); t++) {
      if (t % interval === 0) for (const e of act(s, ratio, together)) record(e, 'manual');
      for (const e of G.tick(s)) record(e, 'auto');
      if (s.trueAt && !atGate) atGate = ending(s);
    }
    if (G.sectUnlocked(s)) visits.sect ||= visit;
    if (s.rebirths) visits.rebirth ||= visit;
    if (s.ascended) visits.ascend ||= visit;
    if (s.trueAt) visits.gate ||= visit;
    if (s.seals === B.SEALS.length) visits.seals ||= visit;
    const after = milestones(s);
    const advanced = after.peak > before.peak || after.achievements > before.achievements ||
      after.pictures > before.pictures || after.seals > before.seals;
    rows.push({
      visit, arrival, hint: visit === 1 ? 'start' : advice?.action?.target ?? (advice ? 'text' : 'none'),
      ready, gateOnReturn, advanced, ...after, breaks, rebirths: s.rebirths - resets, trials: s.kalpas - trials,
    });
  }
  const pre = rows.filter(r => !visits.gate || r.visit < visits.gate);
  const returns = pre.filter(r => r.visit > 1);
  const hints = (key: keyof typeof pre[number]['ready']) =>
    returns.filter(r => r.ready[key]).map(r => [r.visit, r.hint]);
  function totalBreaks(period: typeof pre) {
    const sum = (key: keyof typeof pre[number]['breaks']) => period.reduce((n, r) => n + r.breaks[key], 0);
    return {
      manual: sum('manual'), auto: sum('auto'), away: sum('away'),
      revisited: sum('revisited'), manualRevisited: sum('manualRevisited'),
      groups: sum('groups'), saved: sum('saved'), inputs: sum('manual') - sum('saved'),
    };
  }
  const beforeGateVisit = {
    rebirths: pre.reduce((n, r) => n + r.rebirths, 0),
    breaks: totalBreaks(pre),
    firstWeekBreaks: totalBreaks(pre.slice(0, 7 * visitsPerDay)),
    hintsByVisit: pre.map(r => r.hint),
    noNewMark: pre.filter(r => !r.advanced).map(r => r.visit),
    doubleBone: hints('doubleBone'), doubleSpirit: hints('doubleSpirit'), ascend: hints('ascend'),
  };
  return {
    minutes, visitsPerDay, ratio, actEvery, firstSeconds, visits, atGate, beforeGateVisit,
    rows: process.argv.includes('--details') ? rows : undefined,
  };
}

export function comparePacing(act: Act, actEvery: number) {
  const schedules = [[5, 2, 1.5], [15, 2, 1.5], [30, 1, 1.5], [15, 2, 2], [15, 2, 3]];
  const results = schedules.map(([minutes, visits, ratio]) => measure(act, actEvery, minutes, visits, ratio));
  console.log(JSON.stringify(results, null, 2));
}
