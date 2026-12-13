import * as B from '../core/balance';
import * as G from '../core/game';
import sprites from './sprites.json';

export const stations = ['forge', 'refine', 'fire', 'guard'] as const;
export type Station = typeof stations[number];
export const stationNames = { forge: '법보', refine: '연마', fire: '연단로', guard: B.GUARD.name };
export const GUARD_INDEX = B.ARTIFACTS.length;
export const PILL_INDEX = GUARD_INDEX + 1;
export const works = [...B.ARTIFACTS.map(a => a.name), B.GUARD.name, '단약'];
export const COMPLETE_MS = 4600;
export const POUR_MS = 1800;

export function landscape(station: Station): string {
  return `atelier-land-${{ forge: 1, fire: 2, refine: 3, guard: 4 }[station]}.webp`;
}
export function workFile(index: number): string {
  return index === PILL_INDEX ? sprites.atelier.elixirs[2].file : sprites.atelier.jewels[index].file;
}
export function originalFile(index: number): string {
  return index === PILL_INDEX ? 'item-pill.webp' : `reward-item-artifact-${index}.webp`;
}

export function accessible(s: G.GameState, station: Station): boolean {
  switch (station) {
    case 'forge': return G.artifactUnlocked(s);
    case 'refine': return G.artifactRefineUnlocked(s);
    case 'fire': return G.furnaceUnlocked(s);
    case 'guard': return G.kalpaUnlocked(s);
  }
}
export function hasWork(s: G.GameState, index: number): boolean {
  if (index === PILL_INDEX) return s.pills > 0;
  if (index === GUARD_INDEX) return s.guard;
  return index >= 0 && index < s.artifacts;
}

export interface Completion {
  station: Station;
  index: number;
  at: number;
  replay: boolean;
}

/** 획득 사건을 그림의 시간으로 바꾼다. 다시 보기에는 획득 처리가 없다. */
export function completedWork(e: G.GameEvent, at: number): Completion | null {
  switch (e.type) {
    case 'artifact': return { station: 'forge', index: e.artifact, at, replay: false };
    case 'artifactRefine': return { station: 'refine', index: e.artifact, at, replay: false };
    case 'guard': return { station: 'guard', index: GUARD_INDEX, at, replay: false };
    case 'pill': return { station: 'fire', index: PILL_INDEX, at, replay: false };
    default: return null;
  }
}

export function replayWork(s: G.GameState, index: number, station: Station, at: number): Completion | null {
  if (!hasWork(s, index)) return null;
  const source = index === PILL_INDEX ? 'fire' : index === GUARD_INDEX ? 'guard'
    : station === 'refine' && index < s.artifactRefines ? 'refine' : 'forge';
  return { station: source, index, at, replay: true };
}

export function defaultStation(s: G.GameState): Station {
  if (G.furnaceUnlocked(s) && (s.baking || !G.nextArtifact(s))) return 'fire';
  if (!G.nextArtifact(s) && G.artifactRefineUnlocked(s)) return 'refine';
  return 'forge';
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 1시간짜리 굽기와 몇 초짜리 완성 연출의 시계를 분리한다. */
export function atelierView(s: G.GameState, selected: Station | null, event: Completion | null, now: number, calm: boolean) {
  const station = selected && accessible(s, selected) ? selected : defaultStation(s);
  const showing = event?.station === station && hasWork(s, event.index) &&
    (station !== 'refine' || event.index < s.artifactRefines) && (event.replay || now - event.at < COMPLETE_MS);
  const replay = !!(showing && event.replay);
  const age = showing ? calm ? COMPLETE_MS : Math.max(0, now - event.at) : 0;
  const count = station === 'refine' ? s.artifactRefines : s.artifacts;
  const index = showing ? event.index : station === 'fire' ? PILL_INDEX :
    station === 'guard' ? GUARD_INDEX : Math.min(count, GUARD_INDEX - 1);
  const done = station === 'guard' ? s.guard : station !== 'fire' && count === GUARD_INDEX;
  const resource = station === 'refine' ? s.qi : s.incense;
  const cost = station === 'refine' ? B.ARTIFACT_REFINE_COSTS[index] :
    station === 'guard' ? B.GUARD.cost : B.ARTIFACTS[index]?.cost;
  const fire = station === 'fire';
  const progress = fire ? (s.baking ? clamp(1 - s.bakeLeft / B.PILL_SECONDS) : 0)
    : done ? 1 : station === 'refine' && s.artifacts <= index ? 0 : clamp(resource / cost);
  const percent = Math.floor(progress * 100);
  const elapsed = (B.PILL_SECONDS - s.bakeLeft) * 1000;
  const pouring = !calm && fire && (replay ? age < POUR_MS : !showing && s.baking && elapsed < POUR_MS);
  const phase = replay ? 'replay' : showing ? 'complete' : done ? 'done' : fire && s.baking ? 'baking' : 'ready';
  const sealed = station !== 'guard' && G.sealed(s, fire ? 'pill' : 'artifact');
  return {
    station, index, phase, age, replay, showing: !!showing, sealed, percent,
    progress: calm ? percent / 100 : progress,
    pour: pouring ? clamp((replay ? age : elapsed) / POUR_MS) : null,
    reveal: showing ? Math.max(0, age - (fire && replay ? POUR_MS : 0)) : 0,
  };
}

export type AtelierView = ReturnType<typeof atelierView>;
