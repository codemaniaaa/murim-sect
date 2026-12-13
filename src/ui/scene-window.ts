import { cycleTab, lockSiblings } from './modal-focus';

export type ElementById = <T extends HTMLElement = HTMLElement>(id: string) => T;
type SceneId = 'campaign' | 'grotto' | 'atelier' | 'bond';

export function sceneDialog(id: SceneId, label: string): string {
  return `
    <div class="modal scene-window ${id}-window" data-id="${id}-window" hidden>
      <div role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1" data-id="${id}-sheet"></div>
    </div>`;
}

/** 확대할 때 같은 그림과 조작을 함께 옮긴다. 닫으면 누르고 들어왔던 자리에 돌려놓는다. */
export function sceneWindow(host: HTMLElement, $: ElementById, id: SceneId, refresh: (open: boolean) => void) {
  const panel = $(`${id}-window`);
  const sheet = $(`${id}-sheet`);
  const home = $(`${id}-home`);
  const toggle = $(`${id}-toggle`);
  const label = toggle.textContent;
  let opener: HTMLElement = toggle;
  let unlock: (() => void) | undefined;

  function open(trigger: HTMLElement = toggle): void {
    if (!panel.hidden) return;
    opener = trigger;
    // 그림을 옮기는 동안 아래 비고와 목록의 스크롤 위치를 보존한다.
    home.style.height = `${home.offsetHeight}px`;
    unlock = lockSiblings(host);
    panel.hidden = false;
    sheet.append($(id));
    toggle.textContent = '닫기';
    toggle.setAttribute('aria-expanded', 'true');
    refresh(true);
    panel.scrollTop = 0;
    toggle.focus({ preventScroll: true });
  }

  function close(): void {
    if (panel.hidden) return;
    home.append($(id));
    home.style.removeProperty('height');
    panel.hidden = true;
    unlock?.();
    unlock = undefined;
    toggle.textContent = label;
    toggle.setAttribute('aria-expanded', 'false');
    refresh(false);
    opener.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => panel.hidden ? open() : close());
  panel.addEventListener('pointerdown', event => { if (event.target === panel) close(); });
  return {
    open,
    close,
    expanded: () => !panel.hidden,
    keydown(event: KeyboardEvent): boolean {
      if (panel.hidden) return false;
      if (event.key === 'Escape') close();
      else cycleTab(event, sheet);
      return true;
    },
  };
}
