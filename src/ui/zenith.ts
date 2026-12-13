import './zenith.css';
import { KALPA_BOLTS } from '../core/balance';
import { drawParadise } from '../stage/gate';
import { prepareScene } from '../stage/scene-image';
import { drawTrial } from '../stage/storm';
import { gateFiles, GATE_END_MS, mirrorFile, trialFiles, trialFrame, TRIAL_END_MS } from '../stage/zenith';
import { prefersCalm } from '../timing';

type Sequence = { kind: 'gate' } | { kind: 'trial'; guard: boolean; sawTrial: boolean; thunder?: () => void };

/** 그림이 모두 준비될 때까지 원래 삽화를 남긴다. 마지막 장면은 크기가 달라질 때만 다시 그린다. */
export function playZenith(screen: HTMLElement, scene: Sequence) {
  const canvas = screen.querySelector<HTMLCanvasElement>('.zenith-art');
  const ctx = canvas?.getContext?.('2d');
  if (!canvas || !ctx) return;
  const trial = scene.kind === 'trial';
  const files = trial ? [...trialFiles, ...(scene.guard ? [mirrorFile] : [])] : gateFiles;
  const replay = screen.querySelector<HTMLButtonElement>('.zenith-replay');
  const dial = screen.querySelector<HTMLElement>('.zenith-count');
  const dots = dial?.querySelectorAll('i');
  const duration = trial ? TRIAL_END_MS : GATE_END_MS;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = false;
  let request = 0;
  let born = 0;
  let count = -1;
  let played = false;
  const paint = (now: number) => {
    if (stopped || !screen.isConnected) return;
    const calm = prefersCalm();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, window.devicePixelRatio, 2050 / w, 1550 / h);
    if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
    if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const elapsed = Math.max(0, Math.min(duration, now - born));
    if (scene.kind === 'trial') {
      const frame = trialFrame(elapsed, true, calm);
      drawTrial(ctx, w, h, frame, scene.guard, true);
      if (count !== frame.count && dial && dots) {
        count = frame.count;
        dial.dataset.lit = String(count);
        dots.forEach((dot, i) => dot.classList.toggle('lit', i < count));
        if (count > 0 && !played && !calm && !screen.inert && !document.hidden) {
          played = true;
          scene.thunder?.();
        }
      }
      if (replay) replay.hidden = calm;
    } else {
      const narrow = getComputedStyle(canvas).getPropertyValue('--stacked').trim() === '1';
      drawParadise(ctx, w, h, elapsed, calm, narrow);
    }
    if (!screen.classList.contains('zenith')) screen.classList.add('zenith');
    if (!calm && elapsed < duration) request = requestAnimationFrame(paint);
  };
  function refresh() {
    if (stopped) return;
    cancelAnimationFrame(request);
    request = requestAnimationFrame(paint);
  }
  function restart(e: Event) {
    e.stopPropagation();
    born = performance.now();
    played = false;
    refresh();
  }
  const observer = new ResizeObserver(refresh);
  void prepareScene(files).then(ok => {
    if (!ok || stopped || !screen.isConnected) return;
    // 무대에서 본 첫 천겁만 여운부터 이어 간다.
    played = scene.kind === 'trial' && scene.sawTrial;
    born = performance.now() - (played ? duration - 1200 : 0);
    replay?.addEventListener('click', restart);
    motion.addEventListener('change', refresh);
    observer.observe(canvas);
    refresh();
  });
  return () => {
    stopped = true;
    cancelAnimationFrame(request);
    observer.disconnect();
    motion.removeEventListener('change', refresh);
    replay?.removeEventListener('click', restart);
  };
}

export const trialOverlay = `
  <canvas class="zenith-art" aria-hidden="true"></canvas>
  <div class="zenith-count" aria-hidden="true">${'<i></i>'.repeat(KALPA_BOLTS)}</div>
  <button type="button" class="zenith-replay" hidden>천겁 다시 보기</button>`;
