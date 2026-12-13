import './bond.css';
import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber } from '../core/format';
import { formOf, forms, reportWork, roster, tigerFile } from '../stage/bond';
import type { BondView } from '../stage/bond-paint';
import { scenePainter } from './scene-painter';
import { costumeFor } from '../stage/stage';
import sprites from '../stage/sprites.json';
import { prefersCalm } from '../timing';
import { sceneWindow, type ElementById } from './scene-window';

export const bondTemplate = `
  <div data-id="bond-home" hidden>
    <section class="bond" data-id="bond">
      <div class="bond-bar">
        <button data-id="bond-beast" aria-pressed="true">백호 동행</button>
        <button data-id="bond-avatar" aria-pressed="false" hidden>분신 관리</button>
        <button data-id="bond-toggle" aria-expanded="false" aria-haspopup="dialog">확대</button>
      </div>
      <div class="bond-scene">
        <canvas data-id="bond-canvas" aria-hidden="true"></canvas>
        <div class="bond-name"><span data-id="bond-label"></span><b data-id="bond-title"></b></div>
      </div>
      <div class="bond-details">
        <span data-id="bond-note"></span>
        <button data-id="bond-again" hidden>다시 보기</button>
      </div>
      <div class="bond-forms" data-id="bond-forms" role="group" aria-label="백호의 성장 모습" hidden>
        ${forms.map((f,i) => `<button data-id="bond-form-${i}" aria-pressed="false">
          <img data-id="bond-icon-${i}" alt="" hidden />
          <span>${f.name}<small data-id="bond-mark-${i}"></small></span></button>`).join('')}
      </div>
      <div class="bond-report" data-id="bond-report" hidden></div>
      <div data-id="bond-action"></div>
    </section>
  </div>`;

type Illustrate = (id: string, file: string, fallback?: string) => void;
type Page = BondView['kind'];
const drawBond = scenePainter(async () => (await import('../stage/bond-paint')).drawBond);

export function createBond(host: HTMLElement, $: ElementById, getState: () => G.GameState, illustrate: Illustrate) {
  let page: Page = 'beast';
  let preview: number | null = null;
  let lastForm = -1;
  let started = 0;
  let growth = false;
  let previous: ReturnType<typeof roster> | null = null;
  let news: ReturnType<typeof reportWork> | null = null;
  let newsAt = -Infinity;
  let working = false;
  const section = $('bond');
  const canvas = $<HTMLCanvasElement>('bond-canvas');
  const action = $('bond-action');
  const marker = document.createComment('동행을 펼치기 전 자리');
  const dialog = sceneWindow(host, $, 'bond', open => {
    if (!open) preview = null;
    restart();
    update(getState());
  });

  function restart() {
    started = performance.now();
    growth = false;
    news = previous = null;
    newsAt = -Infinity;
  }
  function write(id: string, value: string) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  function select(id: string, pressed: boolean) {
    if ($(id).ariaPressed !== String(pressed)) $(id).ariaPressed = String(pressed);
  }
  function show(target: Page) {
    if (target === 'avatar' && !G.avatarUnlocked(getState())) return;
    page = target;
    preview = null;
    if (!dialog.expanded()) dialog.open($('bond-' + target));
    else {
      restart();
      update(getState());
    }
  }
  $('bond-beast').addEventListener('click', () => show('beast'));
  $('bond-avatar').addEventListener('click', () => show('avatar'));
  $('bond-again').addEventListener('click', () => {
    restart();
    update(getState());
  });
  forms.forEach((form, index) => {
    $('bond-form-' + index).addEventListener('click', () => {
      const s = getState();
      if (form.at > s.beast) return;
      preview = index === formOf(s.beast) ? null : index;
      restart();
      update(s);
    });
  });

  function beastView(s: G.GameState, now: number): BondView {
    const form = formOf(s.beast);
    if (lastForm !== form) {
      if (lastForm > form) preview = null;
      if (preview === null) {
        started = now;
        growth = lastForm >= 0 && form > lastForm;
      }
      lastForm = form;
    }
    const visible = preview ?? form;
    const sealed = G.sealed(s, 'beast');
    const next = forms[form + 1];
    const level = preview === null ? s.beast : forms[visible].at;
    write('bond-label', `${preview === null ? '영수' : '다시 보기'} · ${level}레벨`);
    write('bond-title', forms[visible].name);
    write('bond-note', preview !== null ? `지금은 ${s.beast}레벨 · ${forms[form].name}`
      : sealed ? '봉수 금제 중 · 백호가 전투를 쉰다'
      : growth && now - started < 2300 ? `${forms[form].at}레벨 달성 · 백호가 자랐다`
      : next ? `${next.name}까지 ${next.at - s.beast}레벨` : '세 가지 성장 모습을 모두 열었다');
    $('bond-forms').hidden = !dialog.expanded();
    $('bond-again').hidden = !dialog.expanded() || prefersCalm() || sealed;
    $('bond-report').hidden = true;
    if (dialog.expanded()) forms.forEach((stage, i) => {
      const unlocked = form >= i;
      const control = $<HTMLButtonElement>('bond-form-' + i);
      control.disabled = !unlocked;
      select('bond-form-' + i, visible === i);
      $('bond-icon-' + i).hidden = !unlocked;
      if (unlocked) illustrate('bond-icon-' + i, tigerFile(i), sprites.beast.sit.file);
      write('bond-mark-' + i, i === form ? '현재' : `${stage.at}레벨${unlocked ? '' : '에 공개'}`);
    });
    return { kind: 'beast', form: visible, sealed, robe: costumeFor(s.stage), elapsed: now - started, growth };
  }

  function avatarView(s: G.GameState, now: number): BondView {
    if (s.autoSect !== working) {
      working = s.autoSect;
      restart();
    }
    const current = roster(s);
    if (previous && working) {
      const report = reportWork(previous, current);
      if (report.text) {
        if (now - newsAt > 3500) started = now;
        news = report;
        newsAt = now;
      }
    }
    previous = current;
    const next = G.nextAvatarWork(s);
    const nextName = !next ? '' : next.kind === 'recruit' ? B.DISCIPLE_TIERS[next.tier].name + ' 영입' : B.HALLS[next.hall].name + ' 증축';
    const elapsed = now - started;
    const recent = news && now - newsAt < 3500 ? news : null;
    const pose = !working ? 0 : recent ? recent.pose : 1;
    write('bond-label', '하계 문파 · 분신');
    write('bond-title', ['휴식 중', '장부 확인', '제자 맞이', '문파 정비'][pose]);
    write('bond-note', recent?.text ?? (working && next ? `다음은 ${nextName} · 은자 ${formatNumber(next.cost)}`
      : working ? '하계 문파를 살피는 중' : '문파를 맡기면 제자를 들이고 전각을 증축한다'));
    $('bond-forms').hidden = $('bond-again').hidden = true;
    $('bond-report').hidden = !dialog.expanded();
    write('bond-report', `분신이 들인 제자 ${formatNumber(s.avatarRecruits)}명 · 연무장 ${current.training}레벨 · 표국 ${current.escort}레벨`);
    return { kind: 'avatar', pose, pupils: G.totalDisciples(s), elapsed };
  }

  function update(s: G.GameState) {
    const enabled = G.beastUnlocked(s);
    $('bond-home').hidden = !enabled;
    if (!enabled && !dialog.expanded()) return;
    const hasAvatar = G.avatarUnlocked(s);
    $('bond-avatar').hidden = !hasAvatar;
    if (!hasAvatar) page = 'beast';
    if (!enabled) {
      dialog.close();
      return;
    }
    const now = performance.now();
    const v = page === 'beast' ? beastView(s, now) : avatarView(s, now);
    const next = dialog.expanded() && preview === null ? $(page + '-entry') : null;
    if (action.firstElementChild !== next) {
      if (action.firstElementChild) marker.replaceWith(action.firstElementChild);
      if (next) {
        next.replaceWith(marker);
        action.append(next);
      }
    }
    select('bond-beast', page === 'beast');
    select('bond-avatar', page === 'avatar');
    const state = page === 'beast' ? preview === null ? 'beast' : 'memory' : working ? 'managing' : 'rest';
    if (section.dataset.view !== state) section.dataset.view = state;
    // 닫힌 책갈피나 다른 화면 뒤의 동행 장면에는 그림을 요청하지 않는다.
    if (document.hidden || host.inert || (!dialog.expanded() && section.closest('[inert]'))) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
    drawBond(canvas, v, now, prefersCalm());
  }

  return {
    update, expanded: dialog.expanded, keydown: dialog.keydown,
    leave() {
      // 다른 책갈피에서 직접 증축한 전각을 분신의 일로 기록하지 않는다.
      if (previous) restart();
    },
    reset() {
      dialog.close();
      page = 'beast';
      preview = null;
      lastForm = -1;
      restart();
    },
  };
}
