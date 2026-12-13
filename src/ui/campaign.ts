import * as B from '../core/balance';
import * as G from '../core/game';
import { formatMultiplier } from '../core/format';
import { campaignView, drawCampaign, type CampaignEvent } from '../stage/campaign';
import { prefersCalm } from '../timing';
import { rivalInfo, rivalStatus } from './expedition';
import { sceneWindow, type ElementById } from './scene-window';
import { tributeGain } from './sectcalc';

export function createCampaign(host: HTMLElement, $: ElementById, getState: () => G.GameState) {
  const section = $('campaign');
  const canvas = $<HTMLCanvasElement>('campaign-field');
  let inspected: number | null = null;
  let victory: CampaignEvent | null = null;
  let march: CampaignEvent | null = null;
  const dialog = sceneWindow(host, $, 'campaign', () => update(getState()));

  const write = (id: string, text: string) => {
    const node = $(id);
    if (node.textContent !== text) node.textContent = text;
  };

  function update(s: G.GameState): void {
    const now = performance.now();
    const view = campaignView(s, inspected, victory, now);
    const { index, status, progress, cleared } = view;
    const rival = B.RIVALS[index];
    const win = status === 'victory';
    const active = status === 'siege';
    const complete = cleared && inspected === null;
    const percent = Math.floor(progress * 100);
    const caption = complete ? '열 문파 평정' : win ? '승전' : active ? `공략 중 · ${percent}%` : rivalStatus(s, index);
    write('campaign-rank', `제${index + 1}전 · ${caption}`);
    write('campaign-name', rival.name);
    write('war-vault-count', `복속 ${s.rivals}/${B.RIVALS.length}곳`);
    if (section.dataset.phase !== status) section.dataset.phase = status;
    const bar = $('campaign-advance');
    bar.hidden = !active;
    bar.style.setProperty('--advance', `${progress * 100}%`);
    const report = win ? `${rival.name} 복속 · ${tributeGain(s.ascended, index + 1)}`
      : complete ? `모든 문파를 복속시켰다 · 은자 수입 ${formatMultiplier(G.tributeSilverMult(s))}`
      : (cleared ? '모든 문파 복속 · ' : '') + rivalInfo(s, inspected);
    write('rival-info', report);
    const seal = $('campaign-seal');
    seal.hidden = !win && !complete;
    write('campaign-seal', complete ? '평정' : '복속');

    B.RIVALS.forEach((r, i) => {
      const cell = $(`rival-banner-${i}`);
      cell.classList.toggle('done', i < s.rivals);
      cell.classList.toggle('next', i === s.rivals);
      cell.classList.toggle('taken', win && index === i);
      const label = `${i + 1}번째 ${r.name}, ${rivalStatus(s, i)}`;
      if (cell.ariaLabel !== label) cell.ariaLabel = label;
      const pressed = String(i === inspected);
      if (cell.ariaPressed !== pressed) cell.ariaPressed = pressed;
      if (i > 0) $(`atlas-road-${i - 1}`).classList.toggle('reached', i <= s.rivals);
    });
    if (!document.hidden && !host.inert) {
      const age = march?.rival === index ? now - march.at : Infinity;
      drawCampaign(canvas, view, now, age, prefersCalm());
    }
  }

  $('atlas-board').addEventListener('click', event => {
    const id = (event.target as Element).closest<HTMLElement>('[data-rival]')?.dataset.rival;
    if (id === undefined) return;
    inspected = inspected === Number(id) ? null : Number(id);
    victory = null;
    update(getState());
  });

  return {
    update,
    reset() {
      inspected = null;
      victory = null;
      march = null;
      dialog.close();
    },
    expanded: dialog.expanded,
    follow() {
      inspected = null;
      victory = null;
    },
    event(e: G.GameEvent, at: number) {
      if (e.type === 'warStart') march = { rival: e.rival, at };
      if (e.type === 'conquest') {
        victory = { rival: e.rival, at };
        inspected = null;
      }
    },
    keydown: dialog.keydown,
  };
}
