import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';

export const returnClimbMarkup = `
  <section class="climb" data-id="climb" tabindex="-1" aria-label="지난 경지로 복귀" hidden>
    <img alt="" data-id="climb-art" />
    <div class="climb-track">
      <div class="climb-heading">
        <strong data-id="climb-goal"></strong>
        <small data-id="climb-time"></small>
      </div>
      <div class="climb-path" aria-hidden="true"><i data-id="climb-fill"></i></div>
    </div>
    <div class="climb-offer">
      <span id="climb-detail" data-id="climb-detail"></span>
      <button type="button" data-id="climb-go" aria-describedby="climb-detail" hidden></button>
    </div>
  </section>`;

/** 돌파 줄은 한 단계씩 그대로 쓴다. 이 띠는 환골탈태한 다음 생에서 지난 경지까지만 열린다. */
export function createReturnClimb(
  find: (id: string) => HTMLElement,
  getState: () => G.GameState,
  write: (node: HTMLElement, text: string) => void,
  act: (events: G.GameEvent[]) => void,
) {
  const strip = find('climb');
  const go = find('climb-go') as HTMLButtonElement;
  const art = find('climb-art') as HTMLImageElement;
  let shown: ReturnType<typeof G.returnClimb> = null;
  let pressed: ReturnType<typeof G.returnClimb> | undefined;

  // 누르는 동안 비무에서 이겨도, 손을 뗄 때 더 비싼 돌파가 실행되면 안 된다.
  go.addEventListener('pointerdown', () => { pressed = shown; });
  go.addEventListener('pointercancel', () => { pressed = undefined; });
  go.addEventListener('keydown', (event) => {
    if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) pressed = shown;
  });
  go.addEventListener('blur', () => { pressed = undefined; });
  go.addEventListener('click', () => {
    const plan = pressed ?? shown;
    pressed = undefined;
    if (!plan || go.hidden || strip.hidden) return;
    const s = getState();
    act(G.climbTogether(s, plan));
    render(s);
  });

  function render(s: G.GameState) {
    const plan = G.returnClimb(s);
    shown = plan;
    // 완료를 잠깐 같은 자리에 남긴다. 오래전에 폐관 중 복귀한 기록은 다시 띄우지 않는다.
    const last = s.runs.at(-1);
    const arrived = !s.ascended && last?.kind === 'rebirth' && last.num === s.rebirths &&
      last.returnSeconds !== undefined && s.stage === last.stage && s.lifeTime >= last.returnSeconds &&
      s.lifeTime - last.returnSeconds < 6 ? last.returnSeconds : undefined;
    const hide = !plan && arrived === undefined;
    if (hide && strip.hidden) return;
    const steps = plan ? plan.to - plan.from : 0;
    if (!plan || steps < 2) {
      if (document.activeElement === go || (!plan && document.activeElement === strip)) {
        (plan ? strip : find('realm-row')).focus({ preventScroll: true });
      }
    }
    if (strip.hidden !== hide) strip.hidden = hide;
    if (hide) return;
    if (!art.getAttribute('src')) art.src = `${import.meta.env.BASE_URL}assets/road-mortal.webp`;
    const bar = find('climb-fill');
    if (!plan) {
      write(find('climb-goal'), `${G.stageName(s.stage)} 복귀 완료`);
      write(find('climb-time'), '');
      write(find('climb-detail'), `걸린 시간 ${formatDuration(arrived!)}`);
      if (!go.hidden) go.hidden = true;
      if (bar.style.width !== '100%') bar.style.width = '100%';
      return;
    }
    write(find('climb-goal'), `${G.stageName(plan.goal)} 복귀 · ${plan.goal - plan.from}단계 남음`);
    write(find('climb-time'), `${formatDuration(Math.floor(s.lifeTime))} 경과`);
    const progress = `${(100 * plan.from / plan.goal).toFixed(1)}%`;
    if (bar.style.width !== progress) bar.style.width = progress;
    const auto = s.autoBreak && G.automationUnlocked(s);
    if (go.hidden !== (steps < 2)) go.hidden = steps < 2;
    write(go, steps >= 2 ? `${steps}단계 돌파` : '');
    const detail = steps >= 2 ? `${G.stageName(plan.to)}까지\n내공 ${formatNumber(plan.cost)} 소모`
      : auto ? '자동 돌파 중' : plan.goal - plan.from === 1 ? '다음 돌파로 복귀' : '두 단계부터 연속 돌파 가능';
    write(find('climb-detail'), detail);
  }

  return render;
}
