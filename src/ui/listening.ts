import { audition, isDuelCue, type Audition } from '../resonance';
import './listening.css';

export interface AuditionPlayer {
  preview(cue: Audition): boolean;
  stopPreview(): void;
}

export const listeningPanel = `<section class="listening" data-id="listening" aria-label="효과음 미리 듣기">
  <div class="listening-title">
    <b>미리 듣기</b>
    <div class="listening-switch" role="group" aria-label="미리 듣기 종류">
      <button data-bank="scene" aria-pressed="true">주요 장면</button>
      <button data-bank="duel" aria-pressed="false">비무</button>
    </div>
  </div>
  <div class="listening-cards">
    ${Object.entries(audition).map(([cue, scene]) => `
      <button data-audition="${cue}" aria-label="${scene.label} 미리 듣기" ${isDuelCue(cue as Audition) ? 'hidden' : ''}>
        <i aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></i>
        <b>${scene.label}</b>
      </button>`).join('')}
  </div>
  <p class="set-hint sound-note" role="status"></p>
</section>`;

export function createListeningPanel(panel: HTMLElement, sound: AuditionPlayer, url: (file: string) => string) {
  const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-audition]');
  const banks = panel.querySelectorAll<HTMLButtonElement>('[data-bank]');
  const info = panel.querySelector<HTMLElement>('[role="status"]')!;
  let timer: number | undefined;
  let reason = '';
  let duel = false;
  let momentsOnly = true;

  function hint() {
    if (reason) return reason;
    if (duel) return momentsOnly ? '‘큰 순간에만 울린다’를 끄면 비무 중에도 들을 수 있다.' : '비무 중에는 경지와 동작에 따라 소리가 달라진다.';
    return '효과음은 음량을 조절한 뒤 한 번 울린다. 다른 탭으로 가면 소리가 멎는다.';
  }
  function prepare() {
    for (const button of buttons) {
      const cue = button.dataset.audition as Audition;
      button.hidden = duel !== isDuelCue(cue);
      if (!button.hidden && !button.style.backgroundImage) button.style.backgroundImage = `url("${url(audition[cue].file)}")`;
    }
  }

  function clear() {
    window.clearTimeout(timer);
    for (const button of buttons) button.classList.remove('playing');
    info.textContent = hint();
  }
  function close() {
    clear();
    sound.stopPreview();
  }
  for (const bank of banks) bank.addEventListener('click', () => {
    const next = bank.dataset.bank === 'duel';
    if (duel === next) return;
    duel = next;
    close();
    panel.classList.toggle('listening-duel', duel);
    for (const b of banks) b.setAttribute('aria-pressed', String(b === bank));
    prepare();
  });
  for (const button of buttons) button.addEventListener('click', () => {
    if (reason) return;
    clear();
    const cue = button.dataset.audition as Audition;
    if (sound.preview(cue)) {
      button.classList.add('playing');
      info.textContent = `${audition[cue].label} 재생 중`;
    } else {
      info.textContent = '소리를 준비 중입니다. 다시 눌러 주세요.';
    }
    timer = window.setTimeout(clear, isDuelCue(cue) ? 800 : cue === 'major' ? 2800 : 1800);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') close();
  });
  return {
    close,
    prepare,
    update(muted: boolean, enabled: boolean, volume: number, moments: boolean) {
      momentsOnly = moments;
      reason = muted ? '모든 소리가 꺼져 있습니다' : !enabled ? '효과음이 꺼져 있습니다' : volume === 0 ? '효과음 음량이 0입니다' : '';
      for (const button of buttons) button.disabled = !!reason;
      if (reason) close();
      else if (!panel.querySelector('.playing')) info.textContent = hint();
    },
  };
}
