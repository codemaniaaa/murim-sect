import '@fontsource/noto-serif-kr/500.css';
import '@fontsource/noto-serif-kr/600.css';
import '@fontsource/noto-serif-kr/700.css';
import '@fontsource/song-myung/400.css';
import '@fontsource/east-sea-dokdo/400.css';
import './ui/style.css';
import * as B from './core/balance';
import { TICK } from './core/balance';
import * as G from './core/game';
import { exportSave, inspectSave } from './core/save';
import { showRecovery } from './ui/support';
import { PATCHES, Sound, renderPatch } from './sound';
import { Stage, ambienceFor, endingArtUrl, sceneArtUrl, titleArtUrl } from './stage/stage';
import * as Store from './storage';
import { formatDuration } from './core/format';
import { playOnce } from './ambience';
import { keptAway } from './kept';
import { SaveKeeper, type SaveNotice } from './keeper';
import { Pace, parseSpeed } from './pace';
import { browserStore, newOwnerId, owns, takeOwnership, watchOwner } from './owner';
import { showElsewhere } from './ui/elsewhere';
import { showEnding } from './ui/ending';
import { epilogue } from './ui/epilogue';
import { loadMomentArt, momentOf, showMoment, type MomentId } from './ui/moment';
import { CREDITS, FONTS, journeyLines, tallyLines } from './ui/record';
import { loadTitleFont, preloadTitleArt, showTitle, type TitleHandle, type TitleInfo } from './ui/title';
import { guardSelection } from './ui/selection';
import { createUi } from './ui/ui';
import { CHAPTERS, chapterFact } from './ui/sect-journey';

/**
 * 진행을 돌리는 간격(밀리초). 화면 그리기와 따로 타이머로 돈다.
 * 브라우저는 가려진 탭의 화면 그리기를 멈추지만 타이머는 1초(가려진 지 5분 뒤로는 1분)마다 불러 준다.
 * 그래서 다른 탭을 보는 동안에도 수련이 이어진다. 전에는 화면 그리기에 묶여 있어서 탭을 가리면 멈췄다가 돌아와서 폐관으로 셈했다
 */
const STEP_MS = 50;
/** 저장하는 간격(밀리초). 탭을 떠날 때에도 저장한다 */
const SAVE_EVERY = 10_000;
/** 끝맺음 장면을 보았는지를 적는 자리. 진행과 따로 둔다 */
const ENDING_KEY = 'murim-sect-ending';
/** 선계의 문이 방금 열렸을 때 끝맺음 장면까지 두는 틈(밀리초). 하늘에 문이 드러나는 것을 먼저 본다 */
const ENDING_AFTER_GATE_MS = 3200;
/** 문이 이미 열린 진행을 열었을 때 끝맺음 장면까지 두는 틈(밀리초) */
const ENDING_AFTER_LOAD_MS = 1200;

/** 물러난 창에서 '여기서 이어 한다'를 눌러 다시 읽는 중임을 적는 자리. 이 탭에서 한 번만 쓴다 */
const RESUME_KEY = 'murim-sect-resume';
/** 다시 읽는 중이면 타이틀 화면을 건너뛴다. 방금 이어 하겠다고 눌렀기 때문이다 */
function takeResume(): boolean {
  try {
    const set = window.sessionStorage.getItem(RESUME_KEY) !== null;
    window.sessionStorage.removeItem(RESUME_KEY);
    return set;
  } catch {
    return false;
  }
}

// 공개판도 주소에 적은 배속을 쓴다. 장면 미리보기와 개발자 도구는 검사용으로만 둔다.
const params = new URLSearchParams(window.location.search);
const speed = parseSpeed(params.get('speed'));
const speedPrefix = speed === 1 ? '' : `${speed}배속 · `;
const inspect = import.meta.env.DEV || import.meta.env.MODE === 'qa';
const previewParams = inspect ? params : null;
/** 타이틀 화면을 건너뛴다. 화면을 만들면서 볼 때 쓴다. 주소 뒤에 ?notitle을 붙인다 */
// 표시는 ?notitle이 붙어 있어도 지운다. 남겨 두면 다음에 열 때 타이틀 화면이 까닭 없이 건너뛰어진다
const resuming = takeResume();
const skipTitle = previewParams?.has('notitle') || resuming;
/** 끝맺음 장면을 문을 열지 않고도 본다. 화면을 만들면서 볼 때 쓴다. 주소 뒤에 ?ending을 붙인다 */
const previewEnding = previewParams?.has('ending');
/** 큰 순간의 그림을 그 일을 이루지 않고도 본다. 주소 뒤에 ?moment=rebirth처럼 붙인다(rebirth, summit, ascend, kalpa) */
const previewMoment = momentOf(previewParams?.get('moment') ?? '')?.id ?? null;

async function boot(): Promise<void> {
  if (!skipTitle) void loadTitleFont();
  // 타이틀과 덮개 화면까지 포함해 게임 전체에서 글자 선택·Ctrl+A·그림 끌기를 막는다
  guardSelection(document);
  const root = document.getElementById('app');
  if (!root) throw new Error('#app이 없다');

  // 이 창이 진행을 맡는다고 먼저 적는다. 먼저 열려 있던 창은 이것을 보고 저장을 멈춘다. 그 뒤에 저장을 읽는다
  // 적지 못했으면 견주지 않는다. 지난번 창의 이름이 남아 있어서 혼자 연 창도 물러나게 된다
  const ownerId = newOwnerId();
  const browser = browserStore();
  const ownerStore = takeOwnership(browser, ownerId);
  /** 물러난 창에서 이어 하려 했는데 이름을 적지 못했다. 다른 창은 이것을 모르고 계속 돈다 */
  const resumeUnclaimed = resuming && browser !== null && ownerStore === null;
  /** 다른 창이 진행을 맡아서 이 창이 물러났는가. 물러난 창은 수련도 저장도 하지 않는다 */
  let yielded = false;

  const loaded = await Store.load();
  if (loaded && 'problem' in loaded) {
    showRecovery(root, loaded.problem, Store.loadBefore, (next) =>
      Store.recoverDamaged(next, Date.now(), () => ownerStore !== null && owns(ownerStore, ownerId)));
    return;
  }
  let state = loaded?.state ?? G.createState();
  let replacing = false;
  const isOwner = () => !yielded && (!ownerStore || owns(ownerStore, ownerId));

  // 무대는 화면 틀이 만들어진 뒤에 생기므로 이름만 먼저 잡아 둔다
  let stage: Stage | null = null;
  const sound = new Sound();
  // 타이틀 화면에 머물러 있는 동안에도 다른 창이 진행을 맡으면 바로 물러난다
  if (ownerStore) watchOwner(ownerId, () => yieldToOther());
  // 흐른 시간을 진행으로 바꾼다. 저장한 뒤로 지난 시간은 들어설 때 폐관 수련이 된다
  const pace = new Pace(Date.now(), loaded?.savedAt ?? null, speed);
  /** 떠 있는 타이틀 화면. 들어간 뒤에는 null이다 */
  let title: TitleHandle | null = null;
  const titleInfo = (fresh: boolean): TitleInfo => {
    const away = pace.away(Date.now());
    return {
      fresh,
      speedPrefix,
      stage: G.stageName(state.stage),
      played: formatDuration(state.time),
      // 깊은 폐관만 폐관 수련이라 부른다. 그보다 짧으면 이어서 수련한 것과 같다
      away: away > B.SECLUSION_DEEP_AFTER ? formatDuration(away) : null,
      ascended: state.ascended,
      art: titleArtUrl(state.ascended),
      tallArt: titleArtUrl(state.ascended, true),
      version: __APP_VERSION__,
    };
  };

  const cover = skipTitle ? null : titleInfo(!loaded);
  if (cover) preloadTitleArt(cover);

  /** 끝맺음 장면이 떠 있는가 */
  let endingUp = false;
  /** 끝맺음 장면을 띄울 때(밀리초). 0이면 아직 정하지 않았다 */
  let endingDue = 0;
  let seenThisVisit = 0;
  /** 끝맺음 장면을 보았는가. 문을 연 때를 적어 두어서, 처음부터 다시 해 문을 또 열면 다시 보인다 */
  const endingSeen = (): boolean => {
    if (seenThisVisit === state.trueAt) return true;
    try {
      return window.localStorage.getItem(ENDING_KEY) === String(state.trueAt);
    } catch {
      return false;
    }
  };
  /** 끝맺음 장면을 띄운다. 게임은 그 밑에서 계속 돈다 */
  function openEnding(preview = false, replay = false): void {
    // 물러난 창은 새 장면을 띄우지 않는다. 알림을 띄운 뒤에 붙은 장면은 막히지 않아서 Tab으로 닿는다
    if (yielded || endingUp || (!preview && !G.trueSummitReached(state))) return;
    endingUp = true;
    // 미리 보는 것은 본 것으로 적지 않는다
    if (!preview) {
      seenThisVisit = state.trueAt;
      try {
        window.localStorage.setItem(ENDING_KEY, String(state.trueAt));
      } catch {
        // 저장소를 쓸 수 없으면 이번에만 보인다
      }
    }
    sound.play('chime');
    const handle = showEnding({
      played: formatDuration(state.trueAt > 0 ? state.trueAt : state.time),
      journey: journeyLines(state),
      tally: tallyLines(state),
      credits: CREDITS,
      fonts: FONTS,
      art: endingArtUrl(),
      version: __APP_VERSION__,
      read: () => epilogue(state),
      replay,
    });
    void handle.closed.then((goal) => {
      endingUp = false;
      sound.play('pluck');
      if (goal && !yielded) ui.openEndingGoal(goal);
    });
  }

  /** 큰 순간의 그림이 떠 있는가 */
  let momentUp = false;
  /** 띄울 차례를 기다리는 큰 순간. 무대의 연출이 끝난 뒤에 뜬다 */
  const momentQueue: { id: MomentId; due: number; sawTrial: boolean }[] = [];
  /**
   * 사건 가운데 큰 순간을 골라 줄을 세운다. 환골탈태와 천겁은 처음 한 번만 그림을 띄운다.
   * 그림은 줄을 세울 때부터 받기 시작해서, 연출이 끝날 즈음에는 와 있다.
   */
  function noteMoments(events: G.GameEvent[]): void {
    for (const e of events) {
      const id: MomentId | null =
        e.type === 'rebirth' && e.count === 1
          ? 'rebirth'
          : e.type === 'summit'
            ? 'summit'
            : e.type === 'ascend'
              ? 'ascend'
              : e.type === 'tribulation' && e.count === 1
                ? 'kalpa'
                : null;
      const def = id ? momentOf(id) : undefined;
      if (!def) continue;
      void loadMomentArt(sceneArtUrl(def.file));
      // 휴대폰에서 수련 무대를 지나쳐 아래쪽 단추를 누른 경우 전체 화면에서 번개를 보여 준다.
      const box = id === 'kalpa' ? ui.canvas.getBoundingClientRect() : undefined;
      const sawTrial = !!box && box.height > 0 && !document.hidden &&
        Math.min(window.innerHeight, box.bottom) - Math.max(0, box.top) >= box.height / 2;
      momentQueue.push({ id: def.id, due: performance.now() + def.after, sawTrial });
    }
  }
  /** 큰 순간의 그림을 띄운다. 게임은 그 밑에서 계속 돈다. 그림을 받지 못하면 띄우지 않는다 */
  function openMoment(id: MomentId, first = false, sawTrial = false): void {
    const def = momentOf(id);
    if (!def || momentUp || endingUp) return;
    momentUp = true;
    const art = sceneArtUrl(def.file);
    // 그 일을 이룬 때. 강호 기록에 적힌 것을 쓴다. 때를 모르면 적지 않는다
    const at = state.annals[id];
    const when = at !== undefined && at > 0 ? `입문 후 ${formatDuration(at)}` : '';
    void loadMomentArt(art).then((ok) => {
      // 그림을 받는 사이에 물러났으면 띄우지 않는다. 알림보다 뒤에 붙어서 막히지 않는다
      if ((!ok && id !== 'kalpa') || yielded) {
        momentUp = false;
        return;
      }
      sound.play('bell');
      // 첫 환골탈태의 그림 한 장에서 제자와 다시 만난다. 이후에는 연대기에서만 다시 본다.
      const reunion = id === 'rebirth' && state.rebirths > 0
        ? { ...def, line: `소하 “${CHAPTERS[2].quote}”\n${chapterFact(state, 2)}` }
        : def;
      const trial = id === 'kalpa' ? { sawTrial, guard: state.guard, thunder: () => sound.play('thunder') } : undefined;
      void showMoment({ def: reunion, art, when, trial }).closed.then(() => {
        momentUp = false;
        sound.play('pluck');
        if (first && id === 'rebirth' && !yielded) ui.offerBackup();
      });
    });
  }

  /** 다른 창이 진행을 맡았다. 이 창의 수련과 저장을 멈추고 알린다. 마지막으로 저장한 뒤의 몇 초는 버린다 */
  function yieldToOther(): void {
    if (yielded) return;
    yielded = true;
    sound.setScene(null, null);
    showElsewhere(() => {
      try {
        window.sessionStorage.setItem(RESUME_KEY, '1');
      } catch {
        // 적지 못하면 타이틀 화면을 거쳐 들어간다
      }
      window.location.reload();
    });
  }

  // 저장한 때는 실제로 적힌 뒤에만 옮긴다. 저장에는 지어낸 시각이 아니라 그때의 벽시계를 적는다
  const keeper = new SaveKeeper(Store.save, () => Date.now(), loaded?.savedAt ?? 0);
  /** 읽지 못했던 저장소가 돌아와서 그 안의 진행을 떠 두었으면 알린다 */
  function tellAside(): void {
    if (Store.tookAside()) ui.notify('읽지 못했던 저장소에서 더 나중의 진행을 찾아 떠 두었다. 설정의 저장에서 ‘직전 진행으로 되돌리기’로 되찾는다');
  }
  /** 저장의 결과를 화면에 알린다. 실패는 시작될 때 한 번 알리고, 다시 적히면 표시를 거둔다 */
  function tell(notice: SaveNotice | null): void {
    if (notice === 'failing') ui.saveTrouble(true);
    else if (notice === 'restored') ui.saveTrouble(false);
    // 읽지 못했던 저장소가 돌아왔는데 더 높은 판의 진행이 들어 있었다. 덮지 않고 멈춘다
    else if (notice === 'held') ui.saveTrouble('held');
    tellAside();
  }

  function saveState(): void {
    if (yielded || replacing) return;
    // 알림을 놓쳤을 때를 대비해 적기 전에 한 번 더 본다
    if (ownerStore && !owns(ownerStore, ownerId)) {
      yieldToOther();
      return;
    }
    void keeper.save(state, isOwner).then(tell);
  }

  /** 진행을 통째로 바꾼다. 처음부터 시작하거나 저장을 가져올 때다. 바꾸기 직전의 진행은 따로 떠 둔다 */
  async function replaceState(next: G.GameState): Promise<boolean> {
    if (replacing) return false;
    if (!isOwner()) { yieldToOther(); return false; }
    replacing = true;
    try {
      const now = Date.now();
      const ok = await Store.replace(state, next, now, isOwner);
      if (!isOwner()) { yieldToOther(); return false; }
      if (!ok) {
        // 직전 진행의 자리에 방금 떠 둔 진행이 있으면 교체가 멈춘다. 까닭을 알린다
        tellAside();
        return false;
      }
      state = next;
      stage?.clearFinish();
      seenThisVisit = 0;
      endingDue = 0;
      tell(keeper.replaced(now));
      pace.reset(Date.now());
      momentQueue.length = 0;
      title?.refresh(titleInfo(state.time === 0));
      return true;
    } finally {
      replacing = false;
    }
  }

  const ui = createUi(
    root,
    () => state,
    () => replaceState(G.createState()),
    (events) => {
      stage?.onEvents(events, performance.now());
      sound.onEvents(events, state);
      noteMoments(events);
    },
    () => {
      stage?.pulse(performance.now());
      sound.tap();
    },
    {
      exportText: () => exportSave(state, Date.now()),
      preview: inspectSave,
      adopt: (next) => replaceState(next),
      before: async () => (await Store.loadBefore())?.state ?? null,
      savedAt: () => keeper.savedAt,
      startedFromBackup: loaded?.from === 'backup',
    },
    {
      muted: () => sound.isMuted(),
      setMuted: (muted) => sound.setMuted(muted),
      effects: () => sound.getEffects(),
      setEffects: (next) => sound.setEffects(next),
      backdrop: () => sound.getBackdrop(),
      setBackdrop: (next) => sound.setBackdrop(next),
      ambienceVolume: () => sound.getAmbienceVolume(),
      setAmbienceVolume: (volume) => sound.setAmbienceVolume(volume),
      musicVolume: () => sound.getMusicVolume(),
      setMusicVolume: (volume) => sound.setMusicVolume(volume),
      volume: () => sound.getVolume(),
      setVolume: (volume, preview) => sound.setVolume(volume, preview),
      turnPage: () => sound.turnPage(),
      setAfterword: (print) => sound.setAfterword(print),
      chime: () => sound.play('bell', 1),
      preview: cue => sound.preview(cue),
      stopPreview: () => sound.stopPreview(),
    },
    () => openEnding(false, true),
    (id) => openMoment(id),
    speedPrefix,
  );
  // 화면 바깥 전용 수묵/선계 배경(CSS --backdrop이 하계·선계 테마에 맞춰 바뀐다)
  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.prepend(backdrop);

  /**
   * 폐관 수련. 자리를 비운 시간을 한꺼번에 진행하고 무엇이 쌓였는지 알린다.
   * 그동안의 사건 가운데 새로 열린 것과 손에 넣은 것만 화면에 전한다.
   */
  function seclude(seconds: number, saveImmediately = true): void {
    const kept: G.GameEvent[] = [];
    const report = G.seclude(state, seconds, (e) => {
      if (keptAway(e) || (seconds > B.SECLUSION_DEEP_AFTER && e.type === 'duelEnd' && e.firstVictory)) kept.push(e);
    });
    ui.onEvents(kept);
    // 자리를 비운 사이에 천하제일이 되었으면 돌아와서 그 그림을 본다
    noteMoments(kept);
    // 깊은 폐관이었으면 복귀 화면이 펼쳐지고 주인공이 폐관실에서 걸어 나온다
    if (ui.onSeclusion(report)) {
      stage?.comeBack(performance.now());
      sound.play('bell');
    }
    if (saveImmediately) saveState();
  }

  // 타이틀 화면. 누르기 전에는 게임을 돌리지도 저장하지도 않는다. 거기에 머문 시간은 자리를 비운 시간에 든다
  if (cover) {
    title = showTitle(root, cover, { settings: () => ui.openSettings('view'), credits: () => ui.openSettings('credits') });
  }
  ui.update();
  stage = new Stage(ui.canvas);
  stage.onHit = (cue, heavy) => sound.hit(cue, heavy);
  stage.draw(state, performance.now());
  if (title) {
    // 타이틀 화면에서 연 설정창의 글(누른 단추의 다짐, 저장한 때)이 따라 바뀌게 화면만 다시 적는다
    let idleDraw = -Infinity;
    const idle = (now: number) => {
      // 물러난 창은 화면을 다시 적지 않는다. 가려진 채로 계속 돌 까닭이 없다
      if (!title || yielded) return;
      if (now - idleDraw >= TICK * 1000) {
        ui.update();
        idleDraw = now;
      }
      requestAnimationFrame(idle);
    };
    requestAnimationFrame(idle);
    await title.entered;
    title = null;
    sound.play('pluck');
  }

  // 표지가 걷히기 시작하면 나머지 그림과 글꼴을 받는다.
  stage.warm();
  ui.warm();

  if (loaded?.from === 'backup') ui.notify('저장을 읽을 수 없어서 예비본에서 이어 간다');
  // 알림은 다른 창이 멈춘다고 했지만 멈추지 못했다. 그대로 두면 두 창의 저장이 서로를 덮는다
  if (resumeUnclaimed) ui.notify('다른 창의 저장을 멈추지 못했다. 진행이 덮어써질 수 있으니 다른 게임 창을 닫는다');
  // 저장한 뒤로 지난 시간은 폐관 수련이 된다. 1분이 안 되게 비운 것도 한 번 정산한다(복귀 화면은 깊은 폐관에만 뜬다)
  pace.enter(() => Date.now(), seclude);
  if (previewEnding) window.setTimeout(() => openEnding(true), ENDING_AFTER_LOAD_MS);
  else if (previewMoment) window.setTimeout(() => openMoment(previewMoment), ENDING_AFTER_LOAD_MS);

  /** 진행에서 나와 아직 화면과 무대, 소리에 넘기지 않은 사건. 화면을 그릴 때 넘긴다 */
  const fresh: G.GameEvent[] = [];

  /** 지난번부터 흐른 시간만큼 진행한다. 타이머와 화면 그리기가 함께 부른다. 먼저 부른 쪽이 돌리고 나중 쪽은 할 것이 없다 */
  function advance(saving = false): void {
    // 물러난 창은 그 자리에서 멈춘다
    if (yielded || replacing) return;
    const step = pace.step(Date.now());
    if ('seclude' in step) {
      seclude(step.seclude, !saving);
      return;
    }
    const hidden = document.visibilityState === 'hidden';
    for (let i = 0; i < step.ticks; i++) {
      for (const e of G.tick(state)) if (!hidden || keptAway(e)) fresh.push(e);
    }
  }

  let lastUiFrame = -Infinity;
  function frame(now: number): void {
    if (yielded) return;
    advance();
    const events = fresh.splice(0);

    // 화면과 무대에 같은 때를 넘긴다. 무대는 이때부터 획을 긋고 화면은 이때부터 세어 낙관을 찍는다
    ui.onEvents(events, now);
    stage?.onEvents(events, now);
    sound.onEvents(events, state);
    noteMoments(events);
    if (events.length || now - lastUiFrame >= TICK * 1000) {
      ui.update();
      lastUiFrame = now;
    }
    stage?.draw(state, now);
    // 무대의 배경에 맞는 환경음을 깔고, 세계에 맞는 음악을 튼다
    sound.setScene(ambienceFor(state), state.ascended ? 'immortal' : 'mortal');
    // 큰 순간의 그림은 무대의 연출이 끝나고, 화면을 덮은 것이 없을 때 띄운다
    if (!momentUp && !endingUp && momentQueue.length > 0 && now >= momentQueue[0].due && !ui.busy()) {
      const { id, sawTrial } = momentQueue.shift()!;
      openMoment(id, true, sawTrial);
    }
    // 선계의 문이 열렸는데 끝맺음을 아직 보지 않았으면 띄운다.
    // 방금 열렸으면 하늘에 문이 드러나는 것을 먼저 보이고, 이미 열려 있었으면 화면이 자리를 잡은 뒤에 띄운다
    if (!endingUp && !momentUp && momentQueue.length === 0 && G.trueSummitReached(state) && !endingSeen()) {
      if (endingDue === 0) endingDue = now + (events.some((e) => e.type === 'trueSummit') ? ENDING_AFTER_GATE_MS : ENDING_AFTER_LOAD_MS);
      else if (now >= endingDue && !ui.busy()) {
        endingDue = 0;
        openEnding();
      }
    } else endingDue = 0;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  window.setInterval(advance, STEP_MS);

  // 절전에서 깨어나거나 탭을 닫을 때 진행 타이머보다 저장이 먼저 올 수 있다.
  // 아직 반영하지 않은 시간을 새 저장 시각이 덮어 버리지 않게 먼저 정산한다.
  function checkpoint(): void {
    if (isOwner()) advance(true);
    saveState();
  }
  window.setInterval(checkpoint, SAVE_EVERY);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') checkpoint();
  });
  window.addEventListener('pagehide', checkpoint);
  // 처음 화면을 누를 때 브라우저에게 저장을 지우지 말아 달라고 청한다. 누르기 전에는 들어주지 않는 브라우저가 있다
  window.addEventListener('pointerdown', () => void Store.askToKeep(), { once: true });

  // 개발자 도구에서 상태를 들여다볼 수 있게 한다
  // seclude(초)를 부르면 그만큼 자리를 비운 것으로 셈한다
  if (inspect) Object.assign(window, {
    murim: {
      get state() {
        return state;
      },
      G,
      seclude,
      // 소리를 화면 없이 그려 볼 때 쓴다
      sound: {
        PATCHES,
        renderPatch,
        loaded: () => sound.loaded(),
        play: (patch: (typeof PATCHES)[number]) => sound.play(patch, 0),
        // 지금 깔려 있는 환경음과, 겹쳐 넘기는 것을 그려 볼 때 쓰는 것
        playing: () => sound.playing(),
        music: () => sound.musicState(),
        musicHurry: () => sound.musicHurry(),
        gains: () => sound.backdropGains(),
        playOnce,
      },
    },
  });
}

void boot();
