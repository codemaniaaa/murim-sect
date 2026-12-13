import { exportSave, inspectSave, SAVE_VERSION } from '../core/save';
import type { GameState } from '../core/game';
import type { Loaded, LoadProblem } from '../storage';
import { downloadSave, importProblem, readPicked, saveSummary } from './savecard';
import './support.css';

type Problem = LoadProblem['problem'];
export type SaveStatus = Problem | 'ready' | 'saved' | 'failed' | 'backup' | 'held';
const descriptions: Record<SaveStatus, string> = {
  ready: '첫 저장 전',
  saved: '자동 저장 정상',
  backup: '예비본으로 시작',
  read: '저장소 읽기 실패',
  version: '새 저장 형식 발견',
  invalid: '저장 손상',
  failed: '자동 저장 실패',
  held: '새 저장 형식 발견 후 쓰기 중지',
};

// 원본 저장, 사용자 입력, 파일 이름, URL, 브라우저 식별자는 받지 않는다.
export function diagnosis(status: SaveStatus, width: number, version: string): string {
  const screen = width < 600 ? '600px 미만' : width < 1000 ? '600~999px' : '1000px 이상';
  return `무림문파 ${version}판 · 저장 형식 ${SAVE_VERSION}판\n${descriptions[status]} (${status}) · 화면 폭 ${screen}`;
}

export function attachSupport(host: HTMLElement, status: () => SaveStatus): void {
  host.innerHTML = `
    <details class="save-help">
      <summary>복구 안내와 오류 문의</summary>
      <p>진행은 이 브라우저에 남는다. 기기를 옮기거나 사이트 데이터를 지우기 전에 파일로 받아 둔다.</p>
      <p>파일은 표지의 설정 → 저장 → 파일에서 불러오기로 연다. 경지와 시간을 살핀 뒤 ‘바꾼다’를 누른다. 실수했다면 ‘직전 진행으로 되돌리기’를 쓴다.</p>
      <h3>문의용 정보</h3>
      <textarea rows="3" readonly aria-label="문의용 정보" spellcheck="false"></textarea>
      <div><button type="button">정보 복사</button><a href="https://github.com/codemaniaaa/murim-sect/issues" target="_blank" rel="noopener noreferrer">GitHub 문의 ↗</a></div>
      <span role="status"></span>
      <p>공개 게시판이다. 저장 파일과 개인 정보는 올리지 않는다. 위 정보와 문제가 생기기 직전의 행동만 적는다.</p>
    </details>`;
  const details = host.querySelector('details')!;
  const field = host.querySelector('textarea')!;
  const feedback = host.querySelector('[role=status]')!;
  const refresh = () => {
    feedback.textContent = '';
    field.value = diagnosis(status(), window.innerWidth, __APP_VERSION__);
  };
  details.addEventListener('toggle', refresh);
  host.querySelector('button')!.addEventListener('click', async () => {
    refresh();
    try {
      await navigator.clipboard.writeText(field.value);
      feedback.textContent = '위 정보를 복사했다. 아직 전송하지 않았다.';
    } catch {
      field.focus();
      field.select();
      feedback.textContent = '위 정보를 선택했다. 직접 복사한다.';
    }
  });
}

const messages: Record<Problem, string> = {
  read: '저장소를 읽을 수 없다. 이 사이트의 쿠키와 사이트 데이터 저장을 허용한 뒤 다시 읽는다.',
  version: '더 새로운 판에서 저장한 진행이다. 최신 판으로 다시 연다.',
  invalid: '저장과 예비본을 읽을 수 없다. 간직해 둔 파일이나 교체 직전의 기록을 확인한다.',
};

/** 읽기 실패와 미래 형식에는 다시 읽기만 제공한다. 손상이 확정돼야 수동 복구를 연다. */
export function showRecovery(root: HTMLElement, problem: Problem, before: () => Promise<Loaded | null>,
  recover: (next: GameState) => Promise<boolean>): void {
  root.innerHTML = `
    <section class="save-recovery" aria-labelledby="recovery-title">
      <div class="recovery-meta">무림문파 · ${__APP_VERSION__}판</div>
      <h1 id="recovery-title">진행을 보호하고 있다</h1>
      <p>${messages[problem]}</p>
      <p>자동 저장을 멈췄다. 이 브라우저의 사이트 데이터는 지우지 않는다.</p>
      <button class="primary" type="button" data-retry>다시 읽기</button>
      <div class="recovery-options" hidden>
        <div class="recovery-before" hidden>
          <b>직전 진행을 찾았다</b>
          <p></p><button type="button" data-extract>직전 진행 파일로 받기</button>
          <button type="button" data-previous>이 기록 확인</button>
        </div>
        <label class="file-pick"><input type="file" accept=".txt,text/plain" />보관한 파일 확인</label>
      </div>
      <div class="recovery-check" hidden>
        <b tabindex="-1">이 진행을 복구할까?</b>
        <p></p>
        <p>손상된 원본은 따로 보관하고 선택한 진행으로 바꾼 뒤 다시 연다.</p>
        <button type="button" data-cancel>그만둔다</button>
        <button type="button" data-recover>복구하고 다시 열기</button>
      </div>
      <div role="status" data-result></div>
      <div data-support></div>
    </section>`;
  const retry = root.querySelector<HTMLButtonElement>('[data-retry]')!;
  retry.onclick = () => window.location.reload();
  retry.focus();
  attachSupport(root.querySelector<HTMLElement>('[data-support]')!, () => problem);
  if (problem !== 'invalid') return;
  const options = root.querySelector<HTMLElement>('.recovery-options')!;
  const check = root.querySelector<HTMLElement>('.recovery-check')!;
  const input = options.querySelector('input')!;
  const result = root.querySelector<HTMLElement>('[data-result]')!;
  const summary = (state: GameState) => {
    const { stage, detail } = saveSummary(state);
    return `${stage} · ${detail}`;
  };
  let read = 0;
  let selected: GameState | null = null;
  const compare = (state: GameState, source: string) => {
    ++read;
    selected = state;
    result.textContent = '';
    options.hidden = true;
    check.hidden = false;
    check.querySelector('p')!.textContent = `${source} · ${summary(state)}`;
    check.querySelector('b')!.focus();
  };
  options.hidden = false;
  input.onchange = async () => {
    const current = ++read;
    const file = await readPicked(input);
    if (!file || current !== read) return;
    const preview = inspectSave(file.text ?? '');
    if ('problem' in preview) result.textContent = importProblem[preview.problem];
    else compare(preview.state, file.name);
  };
  void before().then((copy) => {
    if (!copy) return;
    const panel = root.querySelector<HTMLElement>('.recovery-before')!;
    panel.querySelector('p')!.textContent = summary(copy.state);
    panel.querySelector<HTMLButtonElement>('[data-extract]')!.onclick = () => downloadSave(exportSave(copy.state, copy.savedAt ?? 0), '무림문파-직전');
    panel.querySelector<HTMLButtonElement>('[data-previous]')!.onclick = () => compare(copy.state, '직전 진행');
    panel.hidden = false;
  });
  check.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick = () => {
    selected = null;
    check.hidden = true;
    options.hidden = false;
    result.textContent = '';
    input.focus();
  };
  check.querySelector<HTMLButtonElement>('[data-recover]')!.onclick = async () => {
    if (!selected || check.inert) return;
    check.inert = true;
    retry.disabled = true;
    if (await recover(selected)) return window.location.reload();
    check.inert = false;
    retry.disabled = false;
    result.textContent = '원본을 안전하게 보관할 수 없어 중단했다. 다른 창을 닫고 다시 읽는다. 계속 실패하면 다른 브라우저에서 저장 파일을 연다.';
    result.scrollIntoView({ block: 'nearest' });
  };
}
