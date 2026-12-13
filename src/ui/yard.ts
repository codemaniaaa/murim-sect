import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber } from '../core/format';
import { drawYard, nextHallForm } from '../stage/yard';
import { createYardSky, secondsPerView, yardHourAt, yardHours, type YardHour } from '../stage/yard-sky';
import { prefersCalm } from '../timing';
import { hallGain, sectSeason } from './illustrations';
import { cycleTab, lockSiblings } from './modal-focus';
import { dormantText } from './mortal';

const skyIcons = {
  auto: 'M20 10a8 8 0 1 0-1.3 6.6 M20 4v6h-6 M10 8.5l5 3.5-5 3.5z',
  dawn: 'M2 16h20 M5 20h14 M6 16a6 6 0 0 1 12 0 M12 7V2m-3 3 3-3 3 3 M3 9l2 2m16-2-2 2',
  noon: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M18 6l2-2',
  rain: 'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 1 7z M8 17l-1 3m6-3-1.5 5M18 17l-1 3',
  dusk: 'M2 16h20 M5 20h14 M6 16a6 6 0 0 1 12 0 M12 2v5m-3-3 3 3 3-3 M3 9l2 2m16-2-2 2',
  night: 'M20 15A9 9 0 0 1 9 3a9.2 9.2 0 1 0 11 12z M17 2l.9 3.1L21 6l-3.1.9L17 10l-.9-3.1L13 6l3.1-.9z',
};
const views = [{ id: 'auto', label: '자동', title: `${secondsPerView}초마다 풍경 바꾸기` }, ...yardHours] as const;

export const YARD_TEMPLATE = `
  <div class="modal yard" data-id="yard" hidden>
    <section class="yard-sheet" role="dialog" aria-modal="true" aria-label="산문 둘러보기" data-id="yard-sheet" tabindex="-1">
      <header class="yard-head">
        <div><span aria-hidden="true">門</span><b data-id="yard-season"></b></div>
        <span data-id="yard-income"></span>
        <button data-id="yard-close">닫기</button>
      </header>
      <div class="yard-hours" data-id="yard-hours" role="group" aria-label="산문 풍경 선택">
        ${views.map(v => `<button type="button" data-id="yard-sky-${v.id}" title="${v.title}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${skyIcons[v.id]}"/></svg>${v.label}
        </button>`).join('')}
      </div>
      <div class="yard-scene">
        <canvas data-id="yard-canvas" aria-hidden="true"></canvas>
        <div class="yard-choices" role="group" aria-label="전각 선택">
          ${B.HALL_ORDER.map(id => `
            <button data-id="yard-hall-${id}">
              <b>${B.HALLS[id].name}</b><span data-id="yard-level-${id}"></span>
            </button>`).join('')}
        </div>
      </div>
      <div class="yard-info">
        <div>
          <b data-id="yard-name"></b>
          <p data-id="yard-benefit"></p>
          <span data-id="yard-next"></span>
        </div>
        <div class="yard-action">
          <span data-id="yard-silver"></span>
          <button data-id="yard-buy"></button>
          <span data-id="yard-result" role="status" aria-atomic="true"></span>
        </div>
      </div>
    </section>
  </div>`;

export function formNote(level: number): string {
  const next = nextHallForm(level);
  return next ? `${next}레벨에 외형 변화` : '외형 완성';
}

export function createYard(host: HTMLElement, $: <T extends HTMLElement = HTMLElement>(id: string) => T,
  getState: () => G.GameState, build: (id: B.HallId) => void, ambience: (track: number | null) => void) {
  const panel = $('yard');
  const buy = $<HTMLButtonElement>('yard-buy');
  const canvas = $<HTMLCanvasElement>('yard-canvas');
  const sky = createYardSky();
  const hours = $('yard-hours');
  const buttons = views.map(v => $(`yard-sky-${v.id}`));
  let pinned: YardHour | undefined;
  let active: YardHour | undefined;
  let request = 0;
  let painted = -Infinity;
  let still = '';
  let unlock: (() => void) | undefined;
  let opener: HTMLElement;
  let selected: B.HallId = 'trainingGround';
  let builtAt = -Infinity;
  let builtLevel = 0;

  function write(id: string, value: string): void {
    const node = $(`yard-${id}`);
    if (node.textContent !== value) node.textContent = value;
  }

  // 숫자와 단추는 기존 갱신 주기를 따른다. 산문을 보는 동안에만 그림을 초당 최대 24번 그린다.
  function paint(now: number) {
    request = 0;
    if (!active || panel.hidden || host.inert || document.hidden) return;
    const calm = prefersCalm();
    if (calm || now - painted >= 1000/24) {
      const s = getState();
      const landscape = sectSeason(s.disciples).yard;
      const light = sky.view(landscape, active, now, !pinned, calm);
      // 은자와 수련 시간이 흘러도 완성한 정지 화면은 다시 그리지 않는다.
      const signature = calm ? [
        light.current.file, selected, canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio,
        ...B.HALL_ORDER.map(id => G.hallUnlocked(s, id) ? s.halls[id] : -1),
        ...s.disciples.map(count => count > 0),
      ].join('/') : '';
      if (signature && signature === still) return;
      still = drawYard(canvas, s, landscape, selected, now, calm, builtAt, light) ? signature : '';
      painted = now;
    }
    if (!calm) request = requestAnimationFrame(paint);
  }

  function update(): void {
    if (panel.hidden) return;
    const s = getState();
    const season = sectSeason(s.disciples);
    write('season', season.title);
    write('income', `제자 ${formatNumber(G.totalDisciples(s))}명 · 초당 은자 +${formatNumber(G.silverRate(s))}`);
    for (const id of B.HALL_ORDER) {
      const button = $(`yard-hall-${id}`);
      const active = String(selected === id);
      if (button.getAttribute('aria-pressed') !== active) button.setAttribute('aria-pressed', active);
      write(`level-${id}`, G.hallUnlocked(s, id) ? `${s.halls[id]}레벨` : '미개방');
    }

    const level = s.halls[selected];
    const def = B.HALLS[selected];
    const open = G.hallUnlocked(s, selected);
    const dormant = s.ascended && selected === 'seclusionRoom';
    const price = G.hallCost(selected, level);
    const role = selected === 'trainingGround' && G.warUnlocked(s) ? '제자의 수입과 전력'
      : selected === 'seclusionRoom' ? '깊은 폐관 수련의 내공' : def.role;
    write('name', open ? `${def.name} · ${level}레벨` : def.name);
    if (!open || dormant) {
      write('benefit', dormant ? dormantText('폐관실') : `${G.stageName(def.stage)}에 개방`);
      write('next', dormant ? '' : role);
      write('buy', dormant ? '선계에서 증축 불가' : '미개방');
    } else {
      const after = { ...s, halls: { ...s.halls, [selected]: level + 1 } };
      write('benefit', `${role} ${hallGain(after, selected, level)}`);
      write('next', formNote(level) + (nextHallForm(level) ? '' : ' · 증축 효과는 계속 오릅니다'));
      write('buy', `증축 · 은자 ${formatNumber(price)}`);
    }
    write('silver', `보유 은자 ${formatNumber(s.silver)}`);
    const disabled = !G.canUpgradeHall(s, selected);
    if (buy.disabled !== disabled) buy.disabled = disabled;
    const now = performance.now();
    if (level !== builtLevel || now - builtAt > 2300) {
      write('result', open && !dormant && disabled ? `은자 ${formatNumber(Math.ceil(price - s.silver))} 부족` : '');
    }
    if (host.inert || document.hidden) return;
    const calm = prefersCalm();
    const hour = pinned ?? (calm && active ? active : yardHourAt(s.time));
    if (hour !== active) {
      active = hour;
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(views[i].id === (pinned?.id ?? 'auto')));
        if (views[i].id === hour.id) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      ambience(hour.sound);
    }
    if (!pinned && !calm) {
      hours.style.setProperty('--elapsed', String((s.time % secondsPerView) / secondsPerView));
    } else if (hours.style.length) hours.style.removeProperty('--elapsed');
    if (!request) paint(now);
  }

  function close(): void {
    panel.hidden = true;
    cancelAnimationFrame(request);
    request = 0;
    painted = -Infinity;
    still = '';
    sky.clear();
    pinned = active = undefined;
    ambience(null);
    unlock?.();
    unlock = undefined;
    opener.focus({ preventScroll: true });
  }

  buttons.forEach((button, i) => button.addEventListener('click', () => {
    pinned = i ? yardHours[i - 1] : undefined;
    active = undefined;
    update();
  }));

  for (const source of ['sect', 'halls']) {
    const trigger = $(`yard-from-${source}`);
    trigger.addEventListener('click', () => {
      if (!panel.hidden) return;
      opener = trigger;
      selected = B.HALL_ORDER.find(id => G.canUpgradeHall(getState(), id)) ?? 'trainingGround';
      builtAt = -Infinity;
      unlock = lockSiblings(host);
      panel.hidden = false;
      update();
      panel.scrollTop = 0;
      $('yard-close').focus({ preventScroll: true });
    });
  }
  for (const id of B.HALL_ORDER) {
    $(`yard-hall-${id}`).addEventListener('click', () => {
      if (selected === id) return;
      selected = id;
      builtAt = -Infinity;
      update();
    });
  }
  buy.addEventListener('click', () => {
    const s = getState();
    const before = s.halls[selected];
    build(selected);
    if (s.halls[selected] !== before) {
      builtAt = performance.now();
      builtLevel = s.halls[selected];
      write('result', `${builtLevel}레벨 달성 · ${hallGain(s, selected, before)}`);
    }
    update();
  });
  $('yard-close').addEventListener('click', close);
  panel.addEventListener('pointerdown', event => { if (event.target === panel) close(); });
  return {
    update,
    keydown(event: KeyboardEvent): boolean {
      if (panel.hidden) return false;
      if (event.key === 'Escape') close();
      else cycleTab(event, $('yard-sheet'));
      return true;
    },
  };
}
