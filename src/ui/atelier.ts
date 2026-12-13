import * as B from '../core/balance';
import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';
import { accessible, atelierView, completedWork, hasWork, landscape, originalFile, replayWork,
  stations, stationNames, workFile, works, GUARD_INDEX, PILL_INDEX, type AtelierView, type Completion, type Station } from '../stage/atelier';
import { scenePainter } from './scene-painter';
import sprites from '../stage/sprites.json';
import { prefersCalm } from '../timing';
import { sceneWindow, type ElementById } from './scene-window';

const entry = { forge: 'artifact-entry', refine: 'artifact-refine-entry', fire: 'furnace-entry', guard: 'kalpa-entry' };
const drawAtelier = scenePainter(async () => (await import('../stage/atelier-paint')).drawAtelier);

export const atelierTemplate = `
  <div data-id="atelier-home">
    <section class="atelier" data-id="atelier">
      <div class="atelier-head">
        <b data-id="heaven-stage"></b><span data-id="heaven-progress"></span>
        <button data-id="atelier-toggle" aria-expanded="false" aria-haspopup="dialog">선부 확대</button>
      </div>
      <div class="atelier-scene">
        <canvas data-id="atelier-canvas" aria-hidden="true"><img data-id="chapter-heaven" alt="" /></canvas>
        <div class="atelier-caption"><span data-id="atelier-label"></span>
          <strong data-id="atelier-title"></strong><span data-id="atelier-note"></span>
        </div>
        <div class="atelier-track" data-id="atelier-track" aria-hidden="true"></div>
      </div>
      <div class="atelier-choices" role="group" aria-label="선부에서 할 일">
        ${stations.map(key => `<button data-id="atelier-${key}" aria-pressed="false">${stationNames[key]}</button>`).join('')}
      </div>
      <div class="atelier-result" data-id="atelier-result" hidden>
        <div role="status" aria-atomic="true" data-id="atelier-message"></div>
        <button data-id="atelier-live">현재 보기</button>
      </div>
      <div data-id="atelier-action"></div>
      <div class="atelier-gallery" data-id="atelier-gallery" hidden>
        <div><b>선부 소장품</b><span data-id="atelier-hint"></span></div>
        <div class="atelier-works">
          ${works.map((name, i) => `<button data-id="atelier-work-${i}" disabled aria-pressed="false">
            <img data-id="atelier-icon-${i}" alt="" hidden />
            <span data-id="atelier-name-${i}">${name}</span></button>`).join('')}
        </div>
      </div>
    </section>
  </div>`;

function caption(s: G.GameState, v: AtelierView) {
  const { station, index, phase, percent } = v;
  const name = works[index];
  const water = `영천수 ${formatNumber(G.springStock(s))}병`;
  if (v.showing) {
    const result = station === 'fire' ? '단약 완성' : station === 'refine' ? '연마 완료' :
      station === 'guard' ? '호신 법보 완성' : '법보 완성';
    const artifact = B.ARTIFACTS[index];
    const effect = station === 'fire' ? `영력 생산 +${Math.round(B.PILL_BONUS * 100)}%`
      : station === 'refine' ? `영력 생산 ×${B.ARTIFACT_REFINE_MULT}`
      : station === 'guard' ? `체력 ×${B.GUARD.mult}`
      : `${artifact.kind === 'atk' ? '공격' : '영력 생산'} ×${artifact.mult}`;
    return [v.replay ? '다시 보기' : result, name, v.sealed ? '금제 적용 중' : effect, result];
  }
  if (station === 'fire') {
    if (s.baking) {
      const stage = percent < 1 ? '불 지피기' : percent < 70 ? '영천수 달이기' : '단약 굳히기';
      return [`연단로 · ${percent}%`, stage, `${formatDuration(Math.ceil(s.bakeLeft))} 남음`];
    }
    return ['연단로', G.canBake(s) ? '단약 굽기' : '영천수 필요', water];
  }
  if (phase === 'done') return [stationNames[station], name, v.sealed ? '금제 적용 중' :
    station === 'guard' ? '제작 완료' : station === 'refine' ? '전부 연마했다' : '모두 벼렸다'];
  const refine = station === 'refine';
  const missing = refine && s.artifacts <= index;
  return [refine ? '법보 연마' : station === 'guard' ? '호신 법보' : '법보 제작', name,
    missing ? '먼저 벼려야 한다' : percent === 100 ? refine ? '연마 가능' : '제작 가능' : `${refine ? '영력' : '향화'} ${percent}%`];
}

type Illustrate = (id: string, file: string, fallback?: string) => void;

export function createAtelier(host: HTMLElement, $: ElementById, getState: () => G.GameState, illustrate: Illustrate) {
  const section = $('atelier');
  const canvas = $<HTMLCanvasElement>('atelier-canvas');
  const land = $<HTMLImageElement>('chapter-heaven');
  const action = $('atelier-action');
  let selected: Station | null = null;
  let event: Completion | null = null;
  const marker = document.createComment('선부의 제작 칸');
  const dialog = sceneWindow(host, $, 'atelier', open => {
    if (!open && event?.replay) event = null;
    update(getState());
  });

  // 확대 창 안에서만 선택한 작업의 원래 단추와 자동화 설정을 가져온다.
  function attach(next: HTMLElement | null) {
    const previous = action.firstElementChild;
    if (previous === next) return;
    if (previous) marker.replaceWith(previous);
    if (next) {
      next.replaceWith(marker);
      action.append(next);
    }
  }
  function write(id: string, value: string) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  function pressed(node: HTMLElement, value: boolean) {
    if (node.ariaPressed !== String(value)) node.ariaPressed = String(value);
  }

  function update(s: G.GameState) {
    const now = performance.now();
    const calm = prefersCalm();
    const expanded = dialog.expanded();
    const v = atelierView(s, selected, event, now, calm);
    if (!v.showing) event = null;
    if (expanded) selected = v.station;
    attach(expanded ? $(entry[v.station]) : null);
    if (section.dataset.phase !== v.phase) section.dataset.phase = v.phase;
    if (section.dataset.station !== v.station) section.dataset.station = v.station;
    illustrate('chapter-heaven', landscape(v.station), 'chapter-heaven.webp');
    const [label, title, note, result] = caption(s, v);
    write('atelier-label', label);
    write('atelier-title', title);
    write('atelier-note', note);
    $('atelier-result').hidden = !v.showing;
    if (v.showing) {
      const summary = v.station === 'fire' ? `단약 ${formatNumber(s.pills)}알 · 영천수 ${formatNumber(G.springStock(s))}병 남음`
        : v.station === 'guard' ? `천겁 번개 ${G.kalpaForecast(s).withstood}/${B.KALPA_BOLTS}줄기 견딤`
        : v.station === 'refine' ? `연마 ${s.artifactRefines}/${B.ARTIFACTS.length}점` : `법보 ${s.artifacts}/${B.ARTIFACTS.length}점`;
      const report = v.station === 'fire' ? summary : `${title} · ${summary}`;
      write('atelier-message', v.replay ? `${result} 다시 보기 · ${summary}` : report);
    }
    const track = $('atelier-track');
    track.hidden = v.showing || v.phase === 'done';
    track.style.width = `${v.percent}%`;
    for (const key of stations) {
      const choice = $('atelier-' + key);
      choice.hidden = !accessible(s, key);
      pressed(choice, key === v.station);
    }
    $('atelier-gallery').hidden = !expanded;
    if (expanded) {
      write('atelier-hint', v.station === 'refine' && s.artifactRefines ? '연마한 법보를 누르면 연마 장면을 다시 봅니다' :
        s.artifacts || s.guard || s.pills ? '모은 물건을 누르면 완성 장면을 다시 봅니다' : '완성한 법보가 여기에 놓입니다');
      works.forEach((name, i) => {
        const button = $<HTMLButtonElement>('atelier-work-' + i);
        button.hidden = i === GUARD_INDEX ? !G.kalpaUnlocked(s) : i === PILL_INDEX && !G.furnaceUnlocked(s);
        if (button.hidden) return;
        const owned = hasWork(s, i);
        if (button.disabled === owned) button.disabled = !owned;
        pressed(button, v.replay && i === v.index);
        const icon = $('atelier-icon-' + i);
        icon.hidden = !owned && i !== PILL_INDEX;
        if (owned) illustrate('atelier-icon-' + i, workFile(i), originalFile(i));
        else if (i === PILL_INDEX) illustrate('atelier-icon-' + i, sprites.atelier.elixirs[0].file, 'item-furnace.webp');
        write('atelier-name-' + i, i < s.artifactRefines && v.station === 'refine' ? `${name} · 연마` :
          owned || i >= GUARD_INDEX ? name : `법보 ${i + 1}`);
        button.classList.toggle('polished', i < s.artifactRefines);
      });
    }
    if (!document.hidden && !host.inert) drawAtelier(canvas, land, v, now, calm);
  }

  function show(station: Station, trigger: HTMLElement, replay: Completion | null = null) {
    if (!accessible(getState(), station)) return;
    selected = station;
    event = replay;
    if (!dialog.expanded()) dialog.open(trigger);
    else {
      update(getState());
      const panel = $('atelier-window');
      if (panel.scrollTop > 0) {
        panel.scrollTop = 0;
        $('atelier-toggle').focus({ preventScroll: true });
      }
    }
  }
  for (const key of stations) {
    const choice = $('atelier-' + key);
    choice.addEventListener('click', () => show(key, choice));
  }
  $('atelier-live').addEventListener('click', () => {
    event = null;
    update(getState());
    $('atelier-toggle').focus({ preventScroll: true });
  });
  works.forEach((_, i) => {
    const button = $('atelier-work-' + i);
    button.addEventListener('click', () => {
      const replay = replayWork(getState(), i, selected ?? 'forge', performance.now());
      if (replay) show(replay.station, button, replay);
    });
  });
  return {
    update, expanded: dialog.expanded, close: dialog.close, keydown: dialog.keydown,
    furnace() {
      selected = 'fire';
      event = null;
    },
    reset() {
      dialog.close();
      selected = null;
      event = null;
    },
    event(e: G.GameEvent, at: number) {
      const work = completedWork(e, at);
      if (!work) return;
      // 이어 굽기의 알림이 사용자가 보고 있는 다른 제작 칸이나 다시 보기를 가리지 않는다.
      if (e.type === 'pill' && (event?.replay || (selected && selected !== 'fire'))) return;
      selected = work.station;
      event = work;
    },
  };
}
